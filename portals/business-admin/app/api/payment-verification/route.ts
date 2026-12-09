import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { auth } from "@/lib/auth/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function getContext() {
  const { data } = await auth.getSession();
  const email = data?.user?.email?.toLowerCase() || "";
  const allowed = [...(process.env.PORTAL_ADMIN_EMAILS || "").split(","), ...(process.env.PORTAL_GROUP_ADMIN_EMAILS || "").split(",")].map(v => v.trim().toLowerCase()).filter(Boolean);
  const slug = process.env.PORTAL_BUSINESS_SLUG || "";
  if (!email || !allowed.includes(email)) return { response: NextResponse.json({ error: "Not authorised." }, { status: 403 }) };
  if (!["management", "sweep-feet", "autos", "structural"].includes(slug)) return { response: NextResponse.json({ error: "Business portal is not configured." }, { status: 403 }) };
  if (!process.env.DATABASE_URL) return { response: NextResponse.json({ error: "Database is not configured." }, { status: 500 }) };
  const sql = neon(process.env.DATABASE_URL);
  const rows = await sql`SELECT "id", "name" FROM public."Business" WHERE "slug" = ${slug} AND "isActive" = true LIMIT 1`;
  if (!rows.length) return { response: NextResponse.json({ error: "Business not found." }, { status: 404 }) };
  return { sql, businessId: String(rows[0].id), businessName: String(rows[0].name), adminEmail: email };
}

async function sendPaymentEmail(sql: any, orderId: string, businessName: string) {
  if (!process.env.RESEND_API_KEY) return;
  const rows = await sql`SELECT "reference", "customerName", "customerEmail", "totalKobo"::text AS "totalKobo" FROM public."Order" WHERE "id" = ${orderId} LIMIT 1`;
  const order = rows[0]; if (!order?.customerEmail) return;
  const esc = (v: string) => v.replace(/[&<>"']/g, ch => { const map: Record<string, string> = { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }; return map[ch] || ch; });
  const amount = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(Number(order.totalKobo) / 100);
  const reference = String(order.reference);
  const html = "<div style='font-family:Arial,sans-serif;color:#171717;max-width:600px;margin:auto;line-height:1.6'><h1>Payment confirmed</h1><p>Hello " + esc(String(order.customerName)) + ",</p><p>" + esc(businessName) + " has confirmed receipt of your bank transfer.</p><p><strong>Order reference:</strong> " + esc(reference) + "<br><strong>Amount:</strong> " + amount + "<br><strong>Status:</strong> Payment confirmed</p><p>Track your order at <a href='https://you-i-group-platform-production.up.railway.app/customer#track-order'>your order tracking page</a> using this reference and the phone number used when ordering.</p></div>";
  const response = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ from: "You & I Group <orders@notify.youandicreation.site>", to: [String(order.customerEmail)], subject: "Payment confirmed — tracking code " + reference, html }) });
  if (!response.ok) console.error("Bank transfer confirmation email rejected", response.status, await response.text());
}

export async function GET() {
  try {
    const c = await getContext(); if ("response" in c) return c.response;
    const orders = await c.sql`SELECT o."id", o."reference", o."customerName", o."customerEmail", o."customerPhone", o."totalKobo"::text AS "totalKobo", o."currency", o."createdAt", COALESCE(json_agg(json_build_object('name', i."productName", 'quantity', i."quantity", 'lineTotalKobo', i."lineTotalKobo"::text)) FILTER (WHERE i."id" IS NOT NULL), '[]'::json) AS items FROM public."Order" o LEFT JOIN public."OrderItem" i ON i."orderId" = o."id" WHERE o."businessId" = ${c.businessId} AND o."paymentMethod" = 'bank-transfer' AND o."status" = 'PENDING_PAYMENT' GROUP BY o."id" ORDER BY o."createdAt" ASC LIMIT 300`;
    return NextResponse.json({ businessName: c.businessName, orders }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { console.error("Pending bank transfer list failed", error); return NextResponse.json({ error: "Unable to load pending transfers." }, { status: 500 }); }
}
export async function PATCH(request: NextRequest) {
  try {
    const c = await getContext(); if ("response" in c) return c.response;
    const body = await request.json();
    const orderId = typeof body.orderId === "string" ? body.orderId : "";
    const bankReference = typeof body.bankReference === "string" ? body.bankReference.trim().slice(0, 100) : "";
    if (!orderId) return NextResponse.json({ error: "Select a valid order." }, { status: 400 });
    const orderRows = await c.sql`SELECT "id" FROM public."Order" WHERE "id" = ${orderId} AND "businessId" = ${c.businessId} AND "paymentMethod" = 'bank-transfer' AND "status" = 'PENDING_PAYMENT' LIMIT 1`;
    if (!orderRows.length) return NextResponse.json({ error: "This order is not awaiting a bank-transfer confirmation." }, { status: 409 });
    const paymentId = "pay_" + randomUUID(), paymentReference = "BANK_TRANSFER_" + (bankReference ? bankReference.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 60) + "_" : "") + randomUUID(), updateId = "osu_" + randomUUID();
    const auditId = "audit_" + randomUUID();
    const auditMetadata = JSON.stringify({ adminEmail: c.adminEmail, bankReference: bankReference || null, method: "manual_bank_transfer_verification" });
    const note = "Bank transfer manually verified by an authorised business administrator.";
    const result = await c.sql`WITH updated AS (UPDATE public."Order" SET "status" = 'PAID', "updatedAt" = NOW() WHERE "id" = ${orderId} AND "businessId" = ${c.businessId} AND "paymentMethod" = 'bank-transfer' AND "status" = 'PENDING_PAYMENT' RETURNING "id", "reference", "totalKobo", "currency"), payment AS (INSERT INTO public."Payment" ("id", "orderId", "provider", "providerReference", "amountKobo", "currency", "status", "verifiedAt", "createdAt", "updatedAt") SELECT ${paymentId}, updated."id", 'BANK_TRANSFER', ${paymentReference}, updated."totalKobo", updated."currency", 'SUCCESSFUL', NOW(), NOW(), NOW() FROM updated RETURNING "id"), status_update AS (INSERT INTO public."OrderStatusUpdate" ("id", "orderId", "status", "note", "visibleToCustomer", "createdAt") SELECT ${updateId}, updated."id", 'PAID', ${note}, TRUE, NOW() FROM updated RETURNING "id"), audit AS (INSERT INTO public."AuditLog" ("id", "businessId", "userId", "action", "entityType", "entityId", "metadata", "createdAt") SELECT \${auditId}, \${c.businessId}, NULL, 'PAYMENT_VERIFIED', 'Order', updated."id", \${auditMetadata}::jsonb, NOW() FROM updated RETURNING "id") SELECT updated."id", updated."reference", updated."totalKobo"::text AS "totalKobo" FROM updated INNER JOIN payment ON TRUE INNER JOIN status_update ON TRUE INNER JOIN audit ON TRUE`;
    if (!result.length) return NextResponse.json({ error: "The order was updated by another administrator. Refresh the list." }, { status: 409 });
    try { await sendPaymentEmail(c.sql, orderId, c.businessName); } catch (emailError) { console.error("Business payment confirmation email failed", emailError); }
    return NextResponse.json({ success: true, message: "Transfer verified. The order is now marked as paid.", order: result[0] });
  } catch (error) { console.error("Bank transfer verification failed", error); return NextResponse.json({ error: "Unable to verify this transfer. No payment confirmation was recorded." }, { status: 500 }); }
}
