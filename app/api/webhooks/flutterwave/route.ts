import { NextRequest, NextResponse } from "next/server";
import { verifyAndRecordFlutterwavePayment } from "@/lib/flutterwave";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const expectedHash = process.env.FLW_WEBHOOK_SECRET_HASH;
  const receivedHash = request.headers.get("verif-hash");
  if (!expectedHash || !receivedHash || receivedHash !== expectedHash) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }
  try {
    const payload = await request.json();
    const transactionId = payload?.data?.id;
    const txRef = payload?.data?.tx_ref;
    if (payload?.event === "charge.completed" && payload?.data?.status === "successful" && transactionId && txRef) {
      await verifyAndRecordFlutterwavePayment(String(transactionId), String(txRef));
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Flutterwave webhook processing failed", error);
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}
