import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(request: NextRequest) {
  try {
    const prisma = getPrismaClient();
    const body = await request.json();
    // Honeypot field: ordinary customers leave this hidden field empty.
    if (clean(body.website, 200)) return NextResponse.json({ error: "Unable to submit this request." }, { status: 400 });

    const businessSlug = clean(body.businessSlug, 40);
    const customerName = clean(body.customerName, 100);
    const customerPhone = clean(body.customerPhone, 25);
    const customerEmail = clean(body.customerEmail, 160);
    const serviceName = clean(body.serviceName, 120);
    const description = clean(body.description, 3000);

    if (!businessSlug || !customerName || !customerPhone || !serviceName) {
      return NextResponse.json({ error: "Please complete all required fields." }, { status: 400 });
    }
    const digits = customerPhone.replace(/[^0-9]/g, "");
    if (digits.length < 7 || digits.length > 15) {
      return NextResponse.json({ error: "Enter a valid contact phone number." }, { status: 400 });
    }
    if (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }

    const business = await prisma.business.findUnique({
      where: { slug: businessSlug, isActive: true },
      select: { id: true, name: true }
    });
    if (!business) return NextResponse.json({ error: "Business not found." }, { status: 404 });

    const reference = `YI-SRV-${randomBytes(4).toString("hex").toUpperCase()}`;
    const serviceRequest = await prisma.serviceRequest.create({
      data: {
        businessId: business.id,
        reference,
        customerName,
        customerPhone,
        customerEmail: customerEmail || null,
        serviceName,
        description: description || "Customer requested a follow-up to discuss this service."
      },
      select: { reference: true, status: true, createdAt: true }
    });

    return NextResponse.json({
      message: "Your enquiry has been received. The business team will contact you to arrange the next step.",
      business: business.name,
      request: serviceRequest
    }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "We could not submit your enquiry right now. Please try again later." }, { status: 503 });
  }
}
