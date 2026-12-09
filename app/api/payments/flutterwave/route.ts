import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCustomerSession } from "@/lib/customer-auth";
import { verifyAndRecordFlutterwavePayment } from "@/lib/flutterwave";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function siteUrl(request: NextRequest) {
  return (process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin).replace(/\/$/, "");
}

export async function POST(request: NextRequest) {
  try {
    if (!process.env.FLW_SECRET_KEY) return NextResponse.json({ error: "Online payment is not configured yet." }, { status: 503 });
    const body = await request.json();
    const reference = typeof body.reference === "string" ? body.reference.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!reference || !email) return NextResponse.json({ error: "Order reference and email are required." }, { status: 400 });

    const account = await getCustomerSession();
    const order = await prisma.order.findFirst({
      where: { reference, customerEmail: account?.email ?? email, status: "PENDING_PAYMENT" },
      include: { business: { select: { name: true } } }
    });
    if (!order || (!account && order.customerEmail?.toLowerCase() !== email)) {
      return NextResponse.json({ error: "We could not find an unpaid order matching those details." }, { status: 404 });
    }

    const txRef = "YI-FLW-" + randomBytes(12).toString("hex").toUpperCase();
    await prisma.payment.create({
      data: {
        orderId: order.id,
        provider: "FLUTTERWAVE",
        providerReference: txRef,
        amountKobo: order.totalKobo,
        currency: "NGN",
        status: "INITIATED"
      }
    });

    const amount = (Number(order.totalKobo) / 100).toFixed(2);
    const response = await fetch("https://api.flutterwave.com/v3/payments", {
      method: "POST",
      headers: { Authorization: "Bearer " + process.env.FLW_SECRET_KEY, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        tx_ref: txRef,
        amount,
        currency: "NGN",
        redirect_url: siteUrl(request) + "/api/payments/flutterwave/callback",
        payment_options: "card,banktransfer,ussd",
        customer: { email: order.customerEmail, name: order.customerName, phonenumber: order.customerPhone },
        customizations: { title: order.business.name + " order payment", description: "Payment for order " + order.reference }
      })
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || result?.status !== "success" || typeof result?.data?.link !== "string") {
      await prisma.payment.update({ where: { providerReference: txRef }, data: { status: "FAILED" } });
      console.error("Flutterwave checkout initialization failed", response.status, result);
      return NextResponse.json({ error: "We could not open Flutterwave checkout. Your order is saved and you can try payment again." }, { status: 502 });
    }
    await prisma.payment.update({ where: { providerReference: txRef }, data: { status: "PENDING" } });
    return NextResponse.json({ checkoutUrl: result.data.link }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Flutterwave checkout initialization error", error);
    return NextResponse.json({ error: "We could not start payment right now. Your order has not been marked as paid." }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const txRef = request.nextUrl.searchParams.get("tx_ref") || "";
  const transactionId = request.nextUrl.searchParams.get("transaction_id") || "";
  const status = request.nextUrl.searchParams.get("status") || "";
  const target = new URL("/checkout", siteUrl(request));
  if (txRef && transactionId && status === "successful") {
    try {
      const verified = await verifyAndRecordFlutterwavePayment(transactionId, txRef);
      target.searchParams.set("payment", "successful");
      target.searchParams.set("reference", verified.orderReference);
    } catch (error) {
      console.error("Flutterwave callback verification failed", error);
      target.searchParams.set("payment", "verification_pending");
    }
  } else {
    target.searchParams.set("payment", status === "cancelled" ? "cancelled" : "failed");
  }
  return NextResponse.redirect(target);
}
