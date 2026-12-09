import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getBusinessAccess } from "@/lib/auth/business-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const allowedStatuses = ["PENDING_PAYMENT", "PAID", "PROCESSING", "DISPATCHED", "DELIVERED", "CANCELLED", "REFUND_PENDING", "REFUNDED"];
const clean = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";
const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

async function context() {
  const result = await getBusinessAccess();
  if (!result.ok) return { response: NextResponse.json({ error: result.error }, { status: result.status }) };
  if (!process.env.DATABASE_URL) return { response: NextResponse.json({ error: "Database is not configured." }, { status: 500 }) };
  return { access: result.access, sql: neon(process.env.DATABASE_URL) };
}

export async function GET() {
  try {
    const ctx = await context();
    if ("response" in ctx) return ctx.response;
    const groups = await Promise.all(ctx.access.businesses.map(async (business) => {
      const rows = await ctx.sql`
        SELECT o."id",o."reference",o."customerName",o."customerPhone",o."deliveryAddress",
          o."status",o."currency",CAST(o."subtotalKobo" AS TEXT) AS "subtotalKobo",
          CAST(o."deliveryKobo" AS TEXT) AS "deliveryKobo",CAST(o."totalKobo" AS TEXT) AS "totalKobo",
          o."createdAt",o."updatedAt",
          (SELECT COALESCE(SUM(r."quantity"),0)::integer FROM public."InventoryReservation" r WHERE r."orderId"=o."id" AND r."status"='ACTIVE') AS "reservedQuantity",
          oi."id" AS "itemId",oi."productName",oi."sku",
          oi."quantity",CAST(oi."unitPriceKobo" AS TEXT) AS "unitPriceKobo",
          CAST(oi."lineTotalKobo" AS TEXT) AS "lineTotalKobo"
        FROM public."Order" o
        LEFT JOIN public."OrderItem" oi ON oi."orderId"=o."id"
        WHERE o."businessId"=${business.id}
        ORDER BY o."createdAt" DESC
        LIMIT 500
      `;
      const byId = new Map<string, any>();
      for (const row of rows) {
        const id = String(row.id);
        if (!byId.has(id)) byId.set(id, {
          id, reference: String(row.reference), customerName: String(row.customerName),
          customerPhone: String(row.customerPhone), deliveryAddress: String(row.deliveryAddress || ""),
          status: String(row.status), currency: String(row.currency),
          subtotalKobo: String(row.subtotalKobo), deliveryKobo: String(row.deliveryKobo),
          totalKobo: String(row.totalKobo), createdAt: String(row.createdAt),
          updatedAt: String(row.updatedAt), reservedQuantity: Number(row.reservedQuantity || 0), businessId: business.id,
          businessSlug: business.slug, businessName: business.name, items: []
        });
        if (row.itemId) byId.get(id).items.push({
          name: String(row.productName), sku: row.sku ? String(row.sku) : "",
          quantity: Number(row.quantity), unitPriceKobo: String(row.unitPriceKobo),
          lineTotalKobo: String(row.lineTotalKobo)
        });
      }
      return Array.from(byId.values());
    }));
    return NextResponse.json({ orders: groups.flat().sort((a,b) => b.createdAt.localeCompare(a.createdAt)) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Group orders read failed", error);
    return NextResponse.json({ error: "Unable to load customer orders." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await context();
    if ("response" in ctx) return ctx.response;
    const body = await request.json() as Record<string, unknown>;
    const businessSlug = clean(body.businessSlug, 50);
    const reference = clean(body.reference, 80).toUpperCase();
    const status = clean(body.status, 40);
    const note = clean(body.note, 2000) || null;
    const visibleToCustomer = body.visibleToCustomer !== false;
    if (!reference || !allowedStatuses.includes(status)) {
      return NextResponse.json({ error: "Choose a valid order and status." }, { status: 400 });
    }
    const business = ctx.access.businesses.find((item) => item.slug === businessSlug);
    if (!business) return NextResponse.json({ error: "You do not have access to this business." }, { status: 403 });
    if (!ctx.access.isGroupAdmin && business.role === "STAFF") {
      return NextResponse.json({ error: "Only business administrators can update customer orders." }, { status: 403 });
    }
    const previousRows = await ctx.sql`SELECT "status" FROM public."Order" WHERE "businessId"=${business.id} AND "reference"=${reference} LIMIT 1`;
    if (!previousRows.length) return NextResponse.json({ error: "Order not found in this business." }, { status: 404 });
    const previousStatus = String(previousRows[0].status);
    const rows = await ctx.sql`
      SELECT * FROM public.update_order_status_with_inventory(
        ${business.id}, ${reference}, ${status}::"OrderStatus",
        ${note}, ${visibleToCustomer}, ${ctx.access.email}
      )
    `;
    if (!rows.length) return NextResponse.json({ error: "Order not found in this business." }, { status: 404 });
    if (status === "PAID" && previousStatus !== "PAID" && process.env.RESEND_API_KEY) {
      try {
        const orderRows = await ctx.sql`
          SELECT o."customerName",o."customerEmail",o."reference",CAST(o."totalKobo" AS TEXT) AS "totalKobo"
          FROM public."Order" o WHERE o."businessId"=${business.id} AND o."reference"=${reference} LIMIT 1
        `;
        const customerEmail = String(orderRows[0]?.customerEmail || "").trim();
        if (customerEmail) {
          const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://you-i-group-platform-production.up.railway.app").replace(/\/$/, "");
          const tracker = `${baseUrl}/customer?reference=${encodeURIComponent(reference)}#track-order`;
          const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              from: "You & I Group <orders@notify.youandicreation.site>",
              to: [customerEmail],
              subject: `Payment confirmed — ${business.name} order ${reference}`,
              html: `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#292720;max-width:600px;margin:auto"><h2>Payment confirmed, ${escapeHtml(String(orderRows[0].customerName || "customer"))}.</h2><p>We have confirmed payment for your order with <strong>${escapeHtml(business.name)}</strong>.</p><p><strong>Order reference:</strong> ${escapeHtml(reference)}<br><strong>Amount:</strong> ₦${(Number(orderRows[0].totalKobo) / 100).toLocaleString("en-NG")}</p><p>Your order can now proceed to processing. Use the link below to follow its progress.</p><p><a href="${tracker}" style="display:inline-block;background:#292720;color:#fff;padding:12px 18px;text-decoration:none">Track your order</a></p><p>You &amp; I Group of Companies</p></div>`
            })
          });
          if (!response.ok) console.error("Order payment confirmation email was not accepted by Resend", response.status, await response.text());
        }
      } catch (emailError) {
        console.error("Order payment confirmation email failed", emailError);
      }
    }
    return NextResponse.json({
      updated: true,
      order: { reference: String(rows[0].reference), status: String(rows[0].status) },
      stockDeducted: Boolean(rows[0].stock_deducted), reservationReleased: Boolean(rows[0].reservation_released)
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    console.error("Customer order update failed", error);
    if (message.includes("INSUFFICIENT_STOCK") || message.includes("RESERVED_STOCK_INCONSISTENT")) {
      return NextResponse.json({ error: "There is not enough stock to confirm this order. Update stock or contact the customer before confirming." }, { status: 409 });
    }
    if (message.includes("PAYMENT_CONFIRMATION_REQUIRED")) {
      return NextResponse.json({ error: "Confirm the order as paid before moving it to processing or delivery." }, { status: 409 });
    }
    if (message.includes("ORDER_STATUS_ROLLBACK_NOT_ALLOWED")) {
      return NextResponse.json({ error: "An order cannot be moved back to pending payment after it has advanced. Use the appropriate cancellation or refund status." }, { status: 409 });
    }
    if (message.includes("ORDER_CLOSED")) {
      return NextResponse.json({ error: "A cancelled or refunded order cannot be reopened through this status update." }, { status: 409 });
    }
    return NextResponse.json({ error: "Unable to update this order." }, { status: 500 });
  }
}
