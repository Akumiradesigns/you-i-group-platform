import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { getBusinessAccess } from "@/lib/auth/business-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const allowedStatuses = ["PENDING_PAYMENT", "PAID", "PROCESSING", "DISPATCHED", "DELIVERED", "CANCELLED", "REFUND_PENDING", "REFUNDED"];
const clean = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";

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
          o."createdAt",o."updatedAt",oi."id" AS "itemId",oi."productName",oi."sku",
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
          updatedAt: String(row.updatedAt), businessId: business.id,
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
    const auditId = randomUUID();
    const updateId = randomUUID();
    const rows = await ctx.sql`
      WITH updated AS (
        UPDATE public."Order"
        SET "status"=${status}::"OrderStatus", "updatedAt"=NOW()
        WHERE "businessId"=${business.id} AND "reference"=${reference}
        RETURNING "id","businessId","reference","status"
      ),
      history AS (
        INSERT INTO public."OrderStatusUpdate"
          ("id","orderId","status","note","visibleToCustomer","createdAt")
        SELECT ${updateId},u."id",u."status",${note},${visibleToCustomer},NOW()
        FROM updated u
        RETURNING "orderId"
      ),
      logged AS (
        INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
        SELECT ${auditId},u."businessId",NULL,'CUSTOMER_ORDER_STATUS_UPDATED','Order',u."id",
          jsonb_build_object('reference',u."reference",'status',u."status",'updatedBy',${ctx.access.email}),NOW()
        FROM updated u RETURNING "entityId"
      )
      SELECT u."reference",u."status" FROM updated u
      INNER JOIN logged l ON l."entityId"=u."id"
      INNER JOIN history h ON h."orderId"=u."id"
    `;
    if (!rows.length) return NextResponse.json({ error: "Order not found in this business." }, { status: 404 });
    return NextResponse.json({ updated: true, order: { reference: String(rows[0].reference), status: String(rows[0].status) } });
  } catch (error) {
    console.error("Customer order update failed", error);
    return NextResponse.json({ error: "Unable to update this order." }, { status: 500 });
  }
}
