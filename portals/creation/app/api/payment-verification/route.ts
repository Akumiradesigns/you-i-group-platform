import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { auth } from "@/lib/auth/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function getContext() {
  const { data } = await auth.getSession();
  const email = data?.user?.email?.toLowerCase() || "";
  const allowed = (process.env.CREATION_ADMIN_EMAILS || "").split(",").map(v => v.trim().toLowerCase()).filter(Boolean);
  if (!email || !allowed.includes(email)) return { response: NextResponse.json({ error: "Not authorised." }, { status: 403 }) };
  if (!process.env.DATABASE_URL) return { response: NextResponse.json({ error: "Database is not configured." }, { status: 500 }) };
  const sql = neon(process.env.DATABASE_URL);
  const rows = await sql`SELECT "id" FROM public."Business" WHERE "slug" = 'creation' AND "isActive" = true LIMIT 1`;
  if (!rows.length) return { response: NextResponse.json({ error: "You & I Creation business record was not found." }, { status: 404 }) };
  return { sql, businessId: String(rows[0].id), adminEmail: email };
}

async function sendPaymentEmail(sql: any, orderId: string) {
  if (!process.env.RESEND_API_KEY) return;
  const rows = await sql`SELECT "reference", "customerName", "customerEmail", "totalKobo"::text AS "totalKobo" FROM public."Order" WHERE "id" = ${orderId} LIMIT 1`;
  const order = rows[0]; if (!order?.customerEmail) return;
  const esc = (v: string) => v.replace(/[&<>"']/g, ch => { const map: Record<string, string> = { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }; return map[ch] || ch; });
  const amount = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(Number(order.totalKobo) / 100);
  const reference = String(order.reference);
  const html = "<div style='font-family:Arial,sans-serif;color:#171717;max-width:600px;margin:auto;line-height:1.6'><h1>Payment confirmed</h1><p>Hello " + esc(String(order.customerName)) + ",</p><p>You &amp; I Creation has confirmed receipt of your bank transfer.</p><p><strong>Order reference:</strong> " + esc(reference) + "<br><strong>Amount:</strong> " + amount + "<br><strong>Status:</strong> Payment confirmed</p><p>Track your order at <a href='https://you-i-group-platform-production.up.railway.app/customer#track-order'>your order tracking page</a> using this reference and the phone number used when ordering.</p></div>";
  const response = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ from: "You & I Group <orders@notify.youandicreation.site>", to: [String(order.customerEmail)], subject: "Payment confirmed — tracking code " + reference, html }) });
  if (!response.ok) console.error("Creation payment confirmation email rejected", response.status, await response.text());
}

export async function GET() {
  try {
    const c = await getContext(); if ("response" in c) return c.response;
    await c.sql`
      WITH expired AS (
        UPDATE public."Order"
           SET "status" = 'CANCELLED', "updatedAt" = NOW()
         WHERE "businessId" = ${c.businessId}
           AND "paymentMethod" = 'bank-transfer'
           AND "status" = 'PENDING_PAYMENT'
           AND "paymentExpiresAt" IS NOT NULL
           AND "paymentExpiresAt" <= NOW()
           AND ("paymentReportedAt" IS NULL OR "paymentReportedAt" > "paymentExpiresAt")
         RETURNING "id", "reference"
      ), status_updates AS (
        INSERT INTO public."OrderStatusUpdate" ("id", "orderId", "status", "note", "visibleToCustomer", "createdAt")
        SELECT gen_random_uuid()::TEXT, expired."id", 'CANCELLED'::"OrderStatus",
          'The 30-minute bank-transfer payment window expired without a timely customer payment report.', TRUE, NOW()
        FROM expired
        RETURNING "orderId"
      )
      INSERT INTO public."AuditLog" ("id", "businessId", "userId", "action", "entityType", "entityId", "metadata", "createdAt")
      SELECT gen_random_uuid()::TEXT, ${c.businessId}, NULL, 'BANK_TRANSFER_WINDOW_EXPIRED',
        'Order', expired."id", jsonb_build_object('reference', expired."reference"), NOW()
      FROM expired
      INNER JOIN status_updates ON status_updates."orderId" = expired."id"
    `;
    const orders = await c.sql`SELECT o."id", o."reference", o."customerName", o."customerEmail", o."customerPhone", o."totalKobo"::text AS "totalKobo", o."currency", o."createdAt", o."paymentExpiresAt", o."paymentReportedAt", COALESCE(json_agg(json_build_object('name', i."productName", 'quantity', i."quantity", 'lineTotalKobo', i."lineTotalKobo"::text)) FILTER (WHERE i."id" IS NOT NULL), '[]'::json) AS items FROM public."Order" o LEFT JOIN public."OrderItem" i ON i."orderId" = o."id" WHERE o."businessId" = ${c.businessId} AND o."paymentMethod" = 'bank-transfer' AND o."status" = 'PENDING_PAYMENT' GROUP BY o."id" ORDER BY o."createdAt" ASC LIMIT 300`;
    return NextResponse.json({ businessName: "You & I Creation", orders }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { console.error("Creation pending transfers failed", error); return NextResponse.json({ error: "Unable to load pending transfers." }, { status: 500 }); }
}
export async function PATCH(request: NextRequest) {
  try {
    const c = await getContext(); if ("response" in c) return c.response;
    const body = await request.json();
    const orderId = typeof body.orderId === "string" ? body.orderId : "";
    const bankReference = typeof body.bankReference === "string" ? body.bankReference.trim().slice(0, 100) : "";
    if (!orderId) return NextResponse.json({ error: "Select a valid order." }, { status: 400 });
    const rows = await c.sql`SELECT "id" FROM public."Order" WHERE "id" = ${orderId} AND "businessId" = ${c.businessId} AND "paymentMethod" = 'bank-transfer' AND "status" = 'PENDING_PAYMENT' LIMIT 1`;
    if (!rows.length) return NextResponse.json({ error: "This order is not awaiting a bank-transfer confirmation." }, { status: 409 });
    const paymentId = "pay_" + randomUUID(), paymentReference = "BANK_TRANSFER_" + (bankReference ? bankReference.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 60) + "_" : "") + randomUUID(), auditId = "audit_" + randomUUID();
    const result = await c.sql`WITH updated AS (
      SELECT * FROM public.update_order_status_with_inventory(
        ${c.businessId},
        (SELECT "reference" FROM public."Order"
         WHERE "id" = ${orderId} AND "businessId" = ${c.businessId}
           AND "paymentMethod" = 'bank-transfer' AND "status" = 'PENDING_PAYMENT'
           AND ("paymentExpiresAt" IS NULL OR ("paymentReportedAt" IS NOT NULL AND "paymentReportedAt" <= "paymentExpiresAt"))
         LIMIT 1),
        'PAID'::"OrderStatus",
        'Payment received and verified by You & I Creation.',
        TRUE,
        ${c.adminEmail}
      )
    ), order_row AS (
      SELECT o."id", o."reference", o."totalKobo", o."currency"
      FROM public."Order" o
      INNER JOIN updated ON updated."reference" = o."reference"
      WHERE o."businessId" = ${c.businessId}
    ), payment AS (
      INSERT INTO public."Payment" ("id", "orderId", "provider", "providerReference", "amountKobo", "currency", "status", "verifiedAt", "createdAt", "updatedAt")
      SELECT ${paymentId}, order_row."id", 'BANK_TRANSFER', ${paymentReference}, order_row."totalKobo", order_row."currency", 'SUCCESSFUL', NOW(), NOW(), NOW()
      FROM order_row RETURNING "id"
    ), audit_log AS (
      INSERT INTO public."AuditLog" ("id", "businessId", "action", "entityType", "entityId", "metadata", "createdAt")
      SELECT ${auditId}, ${c.businessId}, 'BANK_TRANSFER_VERIFIED', 'Order', order_row."id",
        jsonb_build_object('orderReference', order_row."reference", 'bankReference', ${bankReference || null}, 'paymentId', ${paymentId}, 'adminEmail', ${c.adminEmail}), NOW()
      FROM order_row RETURNING "id"
    )
    SELECT order_row."id", order_row."reference", order_row."totalKobo"::text AS "totalKobo"
    FROM order_row INNER JOIN payment ON TRUE INNER JOIN audit_log ON TRUE`
    if (!result.length) return NextResponse.json({ error: "The order was updated by another administrator. Refresh the list." }, { status: 409 });
    try { await sendPaymentEmail(c.sql, orderId); } catch (emailError) { console.error("Creation payment confirmation email failed", emailError); }
    return NextResponse.json({ success: true, message: "Transfer verified. The order is now marked as paid." });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    console.error("Creation transfer verification failed", error);
    if (message.includes("INSUFFICIENT_STOCK") || message.includes("PRODUCT_OPTION_UNAVAILABLE") || message.includes("PRODUCT_UNAVAILABLE")) {
      return NextResponse.json({ error: "Payment cannot be confirmed because one or more items are now out of stock. Contact the customer to resolve the order before recording payment." }, { status: 409 });
    }
    return NextResponse.json({ error: "Unable to verify this transfer. No payment confirmation was recorded." }, { status: 500 });
  }
}
