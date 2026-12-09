import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { getBusinessForSlug } from "@/lib/auth/business-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function context(slug: string) {
  const access = await getBusinessForSlug(slug);
  if (!access.ok) return { response: NextResponse.json({ error: access.error }, { status: access.status }) };
  if (!access.access.isGroupAdmin && access.business.role !== "BUSINESS_ADMIN") return { response: NextResponse.json({ error: "Only a business administrator or Group Owner can manage payment settings and verify transfers." }, { status: 403 }) };
  if (!process.env.DATABASE_URL) return { response: NextResponse.json({ error: "Database is not configured." }, { status: 500 }) };
  return {
    sql: neon(process.env.DATABASE_URL),
    businessId: access.business.id,
    businessName: access.business.name,
    businessSlug: access.business.slug,
    adminEmail: access.access.email,
  };
}

async function sendPaymentEmail(sql: any, orderId: string, businessName: string) {
  if (!process.env.RESEND_API_KEY) return;
  const rows = await sql`SELECT "reference", "customerName", "customerEmail", "totalKobo"::text AS "totalKobo" FROM public."Order" WHERE "id" = ${orderId} LIMIT 1`;
  const order = rows[0];
  if (!order?.customerEmail) return;
  const esc = (value: string) => value.replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch] || ch));
  const amount = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(Number(order.totalKobo) / 100);
  const reference = String(order.reference);
  const html = "<div style='font-family:Arial,sans-serif;color:#171717;max-width:600px;margin:auto;line-height:1.6'><h1>Payment confirmed</h1><p>Hello " + esc(String(order.customerName)) + ",</p><p>" + esc(businessName) + " has confirmed receipt of your bank transfer.</p><p><strong>Order reference:</strong> " + esc(reference) + "<br><strong>Amount:</strong> " + amount + "<br><strong>Status:</strong> Payment confirmed</p><p>Track your order at <a href='https://you-i-group-platform-production.up.railway.app/customer#track-order'>your order tracking page</a> using this reference and the phone number used when ordering.</p></div>";
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ from: "You & I Group <orders@notify.youandicreation.site>", to: [String(order.customerEmail)], subject: "Payment confirmed — tracking code " + reference, html }),
  });
  if (!response.ok) console.error("Bank transfer confirmation email rejected", response.status, await response.text());
}

export async function GET(request: NextRequest) {
  try {
    const slug = request.nextUrl.searchParams.get("business")?.trim() || "";
    if (!slug) return NextResponse.json({ error: "Choose a business workspace first." }, { status: 400 });
    const ctx = await context(slug);
    if ("response" in ctx) return ctx.response;
    await ctx.sql`
      WITH expired AS (
        UPDATE public."Order"
           SET "status" = 'CANCELLED', "updatedAt" = NOW()
         WHERE "businessId" = ${ctx.businessId}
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
      SELECT gen_random_uuid()::TEXT, ${ctx.businessId}, NULL, 'BANK_TRANSFER_WINDOW_EXPIRED',
        'Order', expired."id", jsonb_build_object('reference', expired."reference"), NOW()
      FROM expired
      INNER JOIN status_updates ON status_updates."orderId" = expired."id"
    `;
    const orders = await ctx.sql`SELECT o."id", o."reference", o."customerName", o."customerEmail", o."customerPhone", o."totalKobo"::text AS "totalKobo", o."currency", o."createdAt", o."paymentExpiresAt", o."paymentReportedAt", COALESCE(json_agg(json_build_object('name', i."productName", 'quantity', i."quantity", 'lineTotalKobo', i."lineTotalKobo"::text)) FILTER (WHERE i."id" IS NOT NULL), '[]'::json) AS items
      FROM public."Order" o
      LEFT JOIN public."OrderItem" i ON i."orderId" = o."id"
      WHERE o."businessId" = ${ctx.businessId} AND o."paymentMethod" = 'bank-transfer' AND o."status" = 'PENDING_PAYMENT'
      GROUP BY o."id" ORDER BY o."createdAt" ASC LIMIT 300`;
    return NextResponse.json({ businessName: ctx.businessName, businessSlug: ctx.businessSlug, orders }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Pending bank transfer list failed", error);
    return NextResponse.json({ error: "Unable to load pending transfers." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const slug = typeof body.businessSlug === "string" ? body.businessSlug.trim() : "";
    const orderId = typeof body.orderId === "string" ? body.orderId : "";
    const bankReference = typeof body.bankReference === "string" ? body.bankReference.trim().slice(0, 100) : "";
    if (!slug) return NextResponse.json({ error: "Choose a business workspace first." }, { status: 400 });
    if (!orderId) return NextResponse.json({ error: "Select a valid order." }, { status: 400 });
    const ctx = await context(slug);
    if ("response" in ctx) return ctx.response;

    const paymentId = "pay_" + randomUUID();
    const paymentReference = "BANK_TRANSFER_" + (bankReference ? bankReference.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 60) + "_" : "") + randomUUID();
    const auditId = "audit_" + randomUUID();
    const result = await ctx.sql`WITH updated AS (
        SELECT * FROM public.update_order_status_with_inventory(
          ${ctx.businessId},
          (SELECT "reference" FROM public."Order"
           WHERE "id" = ${orderId} AND "businessId" = ${ctx.businessId}
             AND "paymentMethod" = 'bank-transfer' AND "status" = 'PENDING_PAYMENT'
             AND ("paymentExpiresAt" IS NULL OR ("paymentReportedAt" IS NOT NULL AND "paymentReportedAt" <= "paymentExpiresAt"))
           LIMIT 1),
          'PAID'::"OrderStatus",
          ${"Payment received and verified by " + ctx.businessName + "."},
          TRUE,
          ${ctx.adminEmail}
        )
      ), order_row AS (
        SELECT o."id", o."reference", o."totalKobo", o."currency"
        FROM public."Order" o
        INNER JOIN updated ON updated."reference" = o."reference"
        WHERE o."businessId" = ${ctx.businessId}
      ), payment AS (
        INSERT INTO public."Payment" ("id", "orderId", "provider", "providerReference", "amountKobo", "currency", "status", "verifiedAt", "createdAt", "updatedAt")
        SELECT ${paymentId}, order_row."id", 'BANK_TRANSFER', ${paymentReference}, order_row."totalKobo", order_row."currency", 'SUCCESSFUL', NOW(), NOW(), NOW()
        FROM order_row RETURNING "id"
      ), audit_log AS (
        INSERT INTO public."AuditLog" ("id", "businessId", "action", "entityType", "entityId", "metadata", "createdAt")
        SELECT ${auditId}, ${ctx.businessId}, 'BANK_TRANSFER_VERIFIED', 'Order', order_row."id",
          jsonb_build_object('orderReference', order_row."reference", 'bankReference', ${bankReference || null}, 'paymentId', ${paymentId}, 'adminEmail', ${ctx.adminEmail}), NOW()
        FROM order_row RETURNING "id"
      )
      SELECT order_row."id", order_row."reference", order_row."totalKobo"::text AS "totalKobo"
      FROM order_row INNER JOIN payment ON TRUE INNER JOIN audit_log ON TRUE`
    if (!result.length) return NextResponse.json({ error: "This order is not awaiting a bank-transfer confirmation, or it was already updated. Refresh the list." }, { status: 409 });
    try {
      await sendPaymentEmail(ctx.sql, orderId, ctx.businessName);
    } catch (emailError) {
      console.error("Business payment confirmation email failed", emailError);
    }
    return NextResponse.json({ success: true, message: "Transfer verified. The order is now marked as paid.", order: result[0] });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    console.error("Bank transfer verification failed", error);
    if (message.includes("INSUFFICIENT_STOCK") || message.includes("PRODUCT_UNAVAILABLE") || message.includes("PRODUCT_OPTION_UNAVAILABLE")) {
      return NextResponse.json({ error: "Payment cannot be confirmed because one or more items are now out of stock. Please contact the customer to resolve the order before recording payment." }, { status: 409 });
    }
    return NextResponse.json({ error: "Unable to verify this transfer. No payment confirmation was recorded." }, { status: 500 });
  }
}
