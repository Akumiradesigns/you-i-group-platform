import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    // Honeypot field: ordinary customers leave this hidden field empty.
    if (clean(body.website, 200)) return NextResponse.json({ error: "Unable to submit this request." }, { status: 400 });

    const businessSlug = clean(body.businessSlug, 40);
    const customerName = clean(body.customerName, 100);
    const customerPhone = clean(body.customerPhone, 25);
    const customerAddress = clean(body.customerAddress ?? body.address, 1000);
    const serviceName = clean(body.serviceName, 120);
    const description = clean(body.description, 3000);

    if (!businessSlug || !customerName || !customerPhone || !customerAddress || !serviceName) {
      return NextResponse.json({ error: "Please provide your full name, phone number, address and the service you need." }, { status: 400 });
    }
    const digits = customerPhone.replace(/[^0-9]/g, "");
    if (digits.length < 7 || digits.length > 15) {
      return NextResponse.json({ error: "Enter a valid contact phone number." }, { status: 400 });
    }

    const business = await prisma.business.findUnique({
      where: { slug: businessSlug, isActive: true },
      select: { id: true, name: true, whatsappNumber: true }
    });
    if (!business) return NextResponse.json({ error: "Business not found." }, { status: 404 });

    const reference = `YI-SRV-${randomBytes(4).toString("hex").toUpperCase()}`;
    const serviceRequest = await prisma.$transaction(async (tx) => {
      const created = await tx.serviceRequest.create({
        data: {
          businessId: business.id,
          reference,
          customerName,
          customerPhone,
          customerAddress,
          serviceName,
          description: description || "Customer requested a follow-up to discuss this service."
        },
        select: { reference: true, status: true, createdAt: true }
      });
      // Persist the business alert in the same transaction as the request.
      // A provider worker is deliberately not enabled until WhatsApp is approved and configured.
      await tx.businessNotification.create({
        data: {
          businessId: business.id,
          eventType: "SERVICE_REQUEST_CREATED",
          recipientNumber: business.whatsappNumber,
          status: "PENDING_PROVIDER_SETUP",
          payload: {
            businessName: business.name,
            reference,
            customerName,
            customerPhone,
            customerAddress,
            serviceName,
            description: description || "Customer requested a follow-up to discuss this service."
          }
        }
      });
      return created;
    });

    return NextResponse.json({
      message: "Your enquiry has been received. Keep your reference number to track its progress.",
      business: business.name,
      whatsappNumber: business.whatsappNumber,
      request: serviceRequest
    }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "We could not submit this request right now. Please try again later." }, { status: 503 });
  }
}
