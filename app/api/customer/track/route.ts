import { NextRequest, NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
function phoneKey(value: string) {
  return value.replace(/[^0-9]/g, "").replace(/^0+/, "");
}

async function checkTrackingLimit(request: NextRequest) {
  const ip = request.headers.get("x-real-ip") || request.headers.get("cf-connecting-ip") || "unknown";
  const keyHash = createHash("sha256").update(ip).digest("hex");
  const rows = await prisma.$queryRaw<Array<{ attempts: number; blockedUntil: Date | null }>>`
    INSERT INTO "CustomerTrackingAttempt"
      ("id", "keyHash", "windowStartedAt", "attempts", "blockedUntil", "createdAt", "updatedAt")
    VALUES (${randomUUID()}, ${keyHash}, NOW(), 1, NULL, NOW(), NOW())
    ON CONFLICT ("keyHash") DO UPDATE SET
      "windowStartedAt" = CASE
        WHEN "CustomerTrackingAttempt"."windowStartedAt" <= NOW() - INTERVAL '15 minutes' THEN NOW()
        ELSE "CustomerTrackingAttempt"."windowStartedAt"
      END,
      "attempts" = CASE
        WHEN "CustomerTrackingAttempt"."windowStartedAt" <= NOW() - INTERVAL '15 minutes' THEN 1
        ELSE "CustomerTrackingAttempt"."attempts" + 1
      END,
      "blockedUntil" = CASE
        WHEN "CustomerTrackingAttempt"."windowStartedAt" <= NOW() - INTERVAL '15 minutes' THEN NULL
        WHEN "CustomerTrackingAttempt"."attempts" + 1 > 5 AND
             ("CustomerTrackingAttempt"."blockedUntil" IS NULL OR "CustomerTrackingAttempt"."blockedUntil" <= NOW())
          THEN NOW() + INTERVAL '15 minutes'
        ELSE "CustomerTrackingAttempt"."blockedUntil"
      END,
      "updatedAt" = NOW()
    RETURNING "attempts", "blockedUntil"
  `;
  const row = rows[0];
  return Boolean(row?.blockedUntil && row.blockedUntil.getTime() > Date.now());
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const reference = clean(body.reference, 80).toUpperCase();
    const digits = phoneKey(clean(body.phone, 25));
    if (!reference || digits.length < 7 || digits.length > 15) {
      return NextResponse.json({ error: "Enter a valid reference number and phone number." }, { status: 400 });
    }
    if (await checkTrackingLimit(request)) {
      return NextResponse.json(
        { error: "Too many tracking attempts. Please wait 15 minutes before trying again." },
        { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": "900" } }
      );
    }

    const order = await prisma.order.findFirst({
      where: { reference },
      select: {
        reference: true, customerPhone: true, status: true, createdAt: true, updatedAt: true,
        totalKobo: true, business: { select: { name: true } },
        items: { select: { productName: true, quantity: true } },
        statusUpdates: {
          where: { visibleToCustomer: true }, orderBy: { createdAt: "desc" }, take: 20,
          select: { status: true, note: true, createdAt: true }
        }
      }
    });
    if (order && phoneKey(order.customerPhone) === digits) {
      return NextResponse.json({
        type: "order", reference: order.reference, status: order.status,
        createdAt: order.createdAt, updatedAt: order.updatedAt,
        total: order.totalKobo.toString(), business: order.business.name,
        items: order.items.map(item => ({ name: item.productName, quantity: item.quantity })),
        updates: order.statusUpdates.map(update => ({ title: update.status.replaceAll("_", " "), details: update.note || "", createdAt: update.createdAt }))
      }, { headers: { "Cache-Control": "no-store" } });
    }

    const service = await prisma.serviceRequest.findFirst({
      where: { reference },
      select: {
        reference: true, customerPhone: true, status: true, createdAt: true, updatedAt: true,
        serviceName: true, business: { select: { name: true } },
        projectUpdates: {
          where: { visibleToCustomer: true },
          orderBy: { createdAt: "desc" },
          take: 20,
          select: { title: true, details: true, createdAt: true }
        }
      }
    });
    if (service && phoneKey(service.customerPhone) === digits) {
      return NextResponse.json({
        type: "service", reference: service.reference, status: service.status,
        createdAt: service.createdAt, updatedAt: service.updatedAt,
        serviceName: service.serviceName, business: service.business.name,
        updates: service.projectUpdates
      }, { headers: { "Cache-Control": "no-store" } });
    }

    return NextResponse.json({ error: "We couldn't find a matching order or request. Check the reference and phone number and try again." }, { status: 404 });
  } catch {
    return NextResponse.json({ error: "Tracking is temporarily unavailable. Please try again later." }, { status: 503 });
  }
}
