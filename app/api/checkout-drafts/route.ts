import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const origin = request.headers.get("origin");
    if (origin && new URL(origin).origin !== request.nextUrl.origin) {
      return NextResponse.json({ ok: false }, { status: 403 });
    }

    const body = await request.json();
    const businessSlug = typeof body.businessSlug === "string" ? body.businessSlug.trim().slice(0, 100) : "";
    const customerName = typeof body.customerName === "string" ? body.customerName.trim().slice(0, 120) : "";
    const customerEmail = typeof body.customerEmail === "string" ? body.customerEmail.trim().toLowerCase().slice(0, 254) : "";
    const customerPhone = typeof body.customerPhone === "string" ? body.customerPhone.trim().slice(0, 40) : "";
    const deliveryAddress = typeof body.deliveryAddress === "string" ? body.deliveryAddress.trim().slice(0, 1000) : "";

    if (!businessSlug || !customerName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const business = await prisma.business.findFirst({
      where: { slug: businessSlug, isActive: true },
      select: { slug: true, name: true }
    });
    if (!business) return NextResponse.json({ ok: false }, { status: 404 });

    await prisma.abandonedCheckout.upsert({
      where: { businessSlug_customerEmail: { businessSlug, customerEmail } },
      create: {
        businessSlug, businessName: business.name, customerName, customerEmail,
        customerPhone, deliveryAddress, lastActivityAt: new Date()
      },
      update: {
        businessName: business.name, customerName, customerPhone, deliveryAddress,
        lastActivityAt: new Date(), reminderAttemptedAt: null
      }
    });

    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Checkout draft capture failed", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
