import { prisma } from "@/lib/prisma";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] ?? char));
}

export async function verifyAndRecordFlutterwavePayment(transactionId: string, expectedTxRef?: string) {
  const secret = process.env.FLW_SECRET_KEY;
  if (!secret) throw new Error("FLW_SECRET_KEY is not configured.");

  const response = await fetch("https://api.flutterwave.com/v3/transactions/" + encodeURIComponent(transactionId) + "/verify", {
    headers: { Authorization: "Bearer " + secret, Accept: "application/json" },
    cache: "no-store"
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.status !== "success" || !result?.data) throw new Error("Flutterwave transaction verification failed.");

  const tx = result.data;
  const txRef = String(tx.tx_ref || "");
  if (!txRef || (expectedTxRef && txRef !== expectedTxRef)) throw new Error("Flutterwave reference mismatch.");

  const payment = await prisma.payment.findUnique({
    where: { providerReference: txRef },
    include: { order: { include: { business: { select: { name: true } }, items: { select: { productName: true, quantity: true, lineTotalKobo: true } } } } }
  });
  if (!payment?.order || payment.provider !== "FLUTTERWAVE") throw new Error("Payment record was not found.");
  const paidKobo = Math.round(Number(tx.amount) * 100);
  if (tx.status !== "successful" || tx.currency !== "NGN" || !Number.isFinite(paidKobo) || paidKobo < Number(payment.amountKobo)) {
    throw new Error("Flutterwave payment is not successful or does not match the order amount.");
  }

  const changed = await prisma.payment.updateMany({
    where: { id: payment.id, status: { not: "SUCCESSFUL" } },
    data: { status: "SUCCESSFUL", verifiedAt: new Date() }
  });
  await prisma.order.update({ where: { id: payment.order.id }, data: { status: "PAID" } });

  if (changed.count > 0 && payment.order.customerEmail && process.env.RESEND_API_KEY) {
    const order = payment.order;
    const naira = (kobo: bigint) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(kobo) / 100);
    const rows = order.items.map(item => "<tr><td style='padding:10px 0'>" + escapeHtml(item.productName) + " × " + item.quantity + "</td><td style='padding:10px 0;text-align:right'>" + naira(item.lineTotalKobo) + "</td></tr>").join("");
    const html = "<div style='font-family:Arial,sans-serif;line-height:1.6'><h1>Payment successful</h1><p>Hello " + escapeHtml(order.customerName) + ",</p><p>We have successfully confirmed your payment for your order with " + escapeHtml(order.business.name) + ".</p><p><strong>Order reference:</strong> " + order.reference + "<br><strong>Payment status:</strong> Successful</p><table style='width:100%;border-collapse:collapse'>" + rows + "<tr><td style='padding:14px 0;font-weight:bold'>Total paid</td><td style='padding:14px 0;text-align:right;font-weight:bold'>" + naira(order.totalKobo) + "</td></tr></table><p>Keep your order reference to track updates. We will notify you when its status changes.</p><p>Regards,<br>You &amp; I Group</p></div>";
    const mail = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ from: "You & I Group <orders@notify.youandicreation.site>", to: [order.customerEmail], subject: "Payment successful — " + order.reference, html })
    });
    if (!mail.ok) console.error("Payment confirmation email was not accepted by Resend", mail.status, await mail.text());
  }
  return { orderReference: payment.order.reference, alreadyConfirmed: changed.count === 0 };
}
