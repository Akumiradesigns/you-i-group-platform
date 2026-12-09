import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const clean = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const reference = clean(body.reference, 80).toUpperCase();
    const customerPhone = clean(body.customerPhone, 25);
    const action = clean(body.action, 20);

    if (!reference || !customerPhone || !["reported", "expire"].includes(action)) {
      return NextResponse.json({ error: "Invalid payment update." }, { status: 400 });
    }

    const order = await prisma.order.findFirst({
      where: { reference, customerPhone, paymentMethod: "bank-transfer", status: "PENDING_PAYMENT" },
      select: { id: true, businessId: true, reference: true, paymentExpiresAt: true, paymentReportedAt: true, items: { select: { sku: true } } }
    });

    if (!order) {
      return NextResponse.json({ error: "This bank-transfer order could not be found or is no longer awaiting payment." }, { status: 404 });
    }

    const now = new Date();
    const expired = Boolean(order.paymentExpiresAt &&
      ((!order.paymentReportedAt && order.paymentExpiresAt.getTime() <= now.getTime()) ||
       (order.paymentReportedAt && order.paymentReportedAt.getTime() > order.paymentExpiresAt.getTime())));

    if (expired) {
      await prisma.$transaction(async (tx) => {
        const changed = await tx.order.updateMany({
          where: { id: order.id, status: "PENDING_PAYMENT" },
          data: { status: "CANCELLED" }
        });
        if (changed.count) {
          await tx.auditLog.create({
            data: {
              id: randomUUID(),
              businessId: order.businessId,
              action: "BANK_TRANSFER_WINDOW_EXPIRED",
              entityType: "Order",
              entityId: order.id,
              metadata: { reference: order.reference, note: "30-minute payment window expired without a customer payment report." }
            }
          });
          await tx.$executeRaw`INSERT INTO public."OrderStatusUpdate"
            ("id", "orderId", "status", "note", "visibleToCustomer", "createdAt")
            VALUES (${randomUUID()}, ${order.id}, 'CANCELLED'::"OrderStatus",
              'The 30-minute bank-transfer payment window expired without a customer payment report.', TRUE, NOW())`;
          for (const item of order.items) {
            if (item.sku?.startsWith("VEH-")) {
              await tx.vehicle.updateMany({
                where: { id: item.sku.slice(4), availability: "RESERVED" },
                data: { availability: "AVAILABLE" }
              });
            }
          }
        }
      });
      return NextResponse.json({ error: "The 30-minute payment window has expired. This order is now closed. Please contact the business if you already transferred the money." }, { status: 410 });
    }

    if (action === "expire") return NextResponse.json({ success: true, expired: false });

    if (order.paymentReportedAt) {
      return NextResponse.json({ success: true, alreadyReported: true, message: "Your payment report has already been received. The business still needs to verify the transfer." });
    }

    const reported = await prisma.$transaction(async (tx) => {
      const updated = await tx.order.updateMany({
        where: { id: order.id, status: "PENDING_PAYMENT", paymentReportedAt: null, OR: [{ paymentExpiresAt: null }, { paymentExpiresAt: { gt: now } }] },
        data: { paymentReportedAt: now }
      });
      if (!updated.count) return false;

      await tx.auditLog.create({
        data: {
          id: randomUUID(),
          businessId: order.businessId,
          action: "CUSTOMER_REPORTED_BANK_TRANSFER",
          entityType: "Order",
          entityId: order.id,
          metadata: { reference: order.reference, reportedAt: now.toISOString() }
        }
      });
      await tx.$executeRaw`INSERT INTO public."OrderStatusUpdate"
        ("id", "orderId", "status", "note", "visibleToCustomer", "createdAt")
        VALUES (${randomUUID()}, ${order.id}, 'PENDING_PAYMENT'::"OrderStatus",
          'Customer marked that the bank transfer has been made. Awaiting business verification.', TRUE, NOW())`;
      return true;
    });

    if (!reported) {
      return NextResponse.json({ error: "The payment window has expired or this order has already been updated. Refresh your order status." }, { status: 409 });
    }

    return NextResponse.json({
      success: true,
      message: "Your payment report has been received. The business will verify the transfer and update your order."
    });
  } catch (error) {
    console.error("Customer bank-transfer payment report failed", error);
    return NextResponse.json({ error: "Unable to update your payment status right now." }, { status: 500 });
  }
}
