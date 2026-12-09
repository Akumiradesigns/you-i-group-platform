import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
function phoneKey(value: string) {
  return value.replace(/[^0-9]/g, "").replace(/^0+/, "");
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const reference = clean(body.reference, 80).toUpperCase();
    const phone = clean(body.phone, 25);
    const digits = phoneKey(phone);
    if (!reference || digits.length < 7 || digits.length > 15) {
      return NextResponse.json({ error: "Enter a valid reference number and phone number." }, { status: 400 });
    }

    // Reference + matching customer phone are both required; no customer records are listed or exposed.
    const orders = await prisma.order.findMany({
      where: { reference },
      select: { id: true, reference: true, customerPhone: true, status: true, createdAt: true, totalKobo: true, paymentMethod: true, paymentExpiresAt: true, paymentReportedAt: true, business: { select: { name: true } } },
      take: 5
    });
    const order = orders.find(item => phoneKey(item.customerPhone) === digits);
    if (order) {
      const statusUpdates = await prisma.$queryRaw<Array<{ id: string; status: string; note: string | null; createdAt: Date }>>`\n        SELECT "id", "status"::text AS "status", "note", "createdAt"\n        FROM public."OrderStatusUpdate"\n        WHERE "orderId" = ${order.id} AND "visibleToCustomer" = TRUE\n        ORDER BY "createdAt" DESC\n        LIMIT 10\n      `;
      return NextResponse.json({
        type: "order", reference: order.reference, status: order.status,
        createdAt: order.createdAt, total: order.totalKobo.toString(), business: order.business.name,
        customerPhone: order.customerPhone, paymentMethod: order.paymentMethod,
        paymentExpiresAt: order.paymentExpiresAt, paymentReportedAt: order.paymentReportedAt,
        updates: statusUpdates.map(update => ({ ...update, createdAt: update.createdAt.toISOString() }))
      }, { headers: { "Cache-Control": "no-store" } });
    }

    const requests = await prisma.serviceRequest.findMany({
      where: { reference },
      select: { reference: true, customerPhone: true, status: true, createdAt: true, serviceName: true, business: { select: { name: true } } },
      take: 5
    });
    const service = requests.find(item => phoneKey(item.customerPhone) === digits);
    if (service) {
      return NextResponse.json({
        type: "service", reference: service.reference, status: service.status,
        createdAt: service.createdAt, serviceName: service.serviceName, business: service.business.name
      }, { headers: { "Cache-Control": "no-store" } });
    }

    return NextResponse.json({ error: "We couldn't find a matching order or request. Check the reference and phone number and try again." }, { status: 404 });
  } catch {
    return NextResponse.json({ error: "Tracking is temporarily unavailable. Please try again later." }, { status: 503 });
  }
}
