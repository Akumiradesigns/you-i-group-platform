import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getBusinessForSlug } from "@/lib/auth/business-access";

export const dynamic = "force-dynamic";
function clean(value: unknown, max: number) { return typeof value === "string" ? value.trim().slice(0, max) : ""; }
async function context() {
  const access = await getBusinessForSlug("structural");
  if (!access.ok) return { error: NextResponse.json({ error: access.error }, { status: access.status }) };
  if (access.business.role === "STAFF") return { error: NextResponse.json({ error: "Only Structural administrators can manage purchase orders." }, { status: 403 }) };
  if (!process.env.DATABASE_URL) return { error: NextResponse.json({ error: "Database is not configured." }, { status: 500 }) };
  return { business: access.business, email: access.access.email, sql: neon(process.env.DATABASE_URL) };
}

export async function GET(request: NextRequest) {
  try {
    const ctx = await context(); if ("error" in ctx) return ctx.error;
    const projectId = clean(request.nextUrl.searchParams.get("projectId"), 120);
    if (!projectId) return NextResponse.json({ error: "Project is required." }, { status: 400 });
    const project = await ctx.sql`SELECT "id" FROM public."ServiceRequest" WHERE "id"=${projectId} AND "businessId"=${ctx.business.id} LIMIT 1`;
    if (!project.length) return NextResponse.json({ error: "Project not found in Structural." }, { status: 404 });
    const orders = await ctx.sql`
      SELECT po."id",po."purchaseOrderNumber",po."supplierName",po."supplierPhone",po."status",
        CAST(po."totalKobo" AS TEXT) AS "totalKobo",po."notes",po."orderedAt",po."expectedAt",po."createdAt",
        COALESCE(jsonb_agg(jsonb_build_object(
          'id',i."id",'description',i."description",'unit',i."unit",'quantityMilli',i."quantityMilli",
          'unitRateKobo',CAST(i."unitRateKobo" AS TEXT),'lineTotalKobo',CAST(i."lineTotalKobo" AS TEXT),
          'receivedQuantityMilli',i."receivedQuantityMilli"
        ) ORDER BY i."createdAt") FILTER (WHERE i."id" IS NOT NULL),'[]'::jsonb) AS items
      FROM public."ProjectPurchaseOrder" po
      LEFT JOIN public."ProjectPurchaseOrderItem" i ON i."purchaseOrderId"=po."id"
      WHERE po."serviceRequestId"=${projectId}
      GROUP BY po."id"
      ORDER BY po."createdAt" DESC LIMIT 200
    `;
    return NextResponse.json({ orders }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Structural purchase order GET failed", error);
    return NextResponse.json({ error: "Unable to load purchase orders." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const ctx = await context(); if ("error" in ctx) return ctx.error;
    const body = await request.json();
    const quoteIds = Array.isArray(body.quoteIds) ? [...new Set(body.quoteIds.map((v: unknown) => clean(v, 120)).filter(Boolean))].slice(0, 100) : [];
    const notes = clean(body.notes, 4000) || null;
    const expectedAtRaw = clean(body.expectedAt, 40);
    const expectedAt = expectedAtRaw ? new Date(expectedAtRaw) : null;
    if (!quoteIds.length) return NextResponse.json({ error: "Select at least one supplier quotation marked SELECTED." }, { status: 400 });
    if (expectedAt && Number.isNaN(expectedAt.getTime())) return NextResponse.json({ error: "Enter a valid expected delivery date." }, { status: 400 });
    const id = "po_" + randomUUID(), auditId = randomUUID();
    const number = "PO-STR-" + randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase();
    const rows = await ctx.sql`
      WITH requested AS (
        SELECT value AS "id" FROM jsonb_array_elements_text(${JSON.stringify(quoteIds)}::jsonb)
      ), target AS MATERIALIZED (
        SELECT q."id",q."serviceRequestId",q."supplierName",q."supplierPhone",q."description",q."unit",
          q."quantityMilli",q."unitRateKobo",q."totalKobo",sr."reference"
        FROM requested r
        JOIN public."ProjectSupplierQuote" q ON q."id"=r."id"
        JOIN public."ServiceRequest" sr ON sr."id"=q."serviceRequestId"
        WHERE sr."businessId"=${ctx.business.id} AND q."status"='SELECTED'
        FOR UPDATE OF q
      ), summary AS (
        SELECT MIN("serviceRequestId") AS "serviceRequestId",MIN("supplierName") AS "supplierName",
          MIN("supplierPhone") AS "supplierPhone",MIN("reference") AS "projectReference",
          SUM("totalKobo")::bigint AS "totalKobo",COUNT(*)::int AS "foundCount",
          COUNT(DISTINCT "supplierName")::int AS "supplierCount",
          COUNT(DISTINCT "serviceRequestId")::int AS "projectCount"
        FROM target
      ), saved AS (
        INSERT INTO public."ProjectPurchaseOrder"
          ("id","serviceRequestId","purchaseOrderNumber","supplierName","supplierPhone","status","totalKobo","notes","expectedAt","createdAt","updatedAt")
        SELECT ${id},s."serviceRequestId",${number},s."supplierName",s."supplierPhone",'DRAFT',s."totalKobo",${notes},${expectedAt},NOW(),NOW()
        FROM summary s
        WHERE s."foundCount"=(SELECT COUNT(*) FROM requested) AND s."supplierCount"=1 AND s."projectCount"=1
        RETURNING "id","serviceRequestId","purchaseOrderNumber","supplierName","supplierPhone","status",CAST("totalKobo" AS TEXT) AS "totalKobo","expectedAt"
      ), copied AS (
        INSERT INTO public."ProjectPurchaseOrderItem"
          ("id","purchaseOrderId","supplierQuoteId","description","unit","quantityMilli","unitRateKobo","lineTotalKobo","createdAt","updatedAt")
        SELECT 'poi_' || md5(random()::text || clock_timestamp()::text || target."id"),saved."id",target."id",
          target."description",target."unit",target."quantityMilli",target."unitRateKobo",target."totalKobo",NOW(),NOW()
        FROM target CROSS JOIN saved RETURNING "id"
      ), audited AS (
        INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
        SELECT ${auditId},${ctx.business.id},NULL,'STRUCTURAL_PURCHASE_ORDER_CREATED','ProjectPurchaseOrder',saved."id",
          jsonb_build_object('purchaseOrderNumber',saved."purchaseOrderNumber",'supplier',saved."supplierName",
            'totalKobo',saved."totalKobo",'itemCount',(SELECT COUNT(*) FROM copied),'createdBy',${ctx.email}),NOW()
        FROM saved RETURNING "id"
      )
      SELECT saved.*,(SELECT COUNT(*) FROM copied)::int AS "itemCount"
      FROM saved JOIN audited ON TRUE
    `;
    if (!rows.length) return NextResponse.json({ error: "Selected quotations must all belong to the same Structural project and supplier, and each must be marked SELECTED." }, { status: 409 });
    return NextResponse.json({ purchaseOrder: rows[0] }, { status: 201 });
  } catch (error) {
    console.error("Structural purchase order create failed", error);
    return NextResponse.json({ error: "Unable to create the purchase order." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const ctx = await context(); if ("error" in ctx) return ctx.error;
    const body = await request.json(), orderId = clean(body.orderId, 120), status = clean(body.status, 30);
    if (!orderId || !["APPROVED","SENT","CANCELLED"].includes(status)) return NextResponse.json({ error: "Choose a valid purchase order action." }, { status: 400 });
    const auditId = randomUUID();
    const rows = await ctx.sql`
      WITH target AS (
        SELECT po."id",po."status" AS "oldStatus",po."purchaseOrderNumber",sr."reference"
        FROM public."ProjectPurchaseOrder" po JOIN public."ServiceRequest" sr ON sr."id"=po."serviceRequestId"
        WHERE po."id"=${orderId} AND sr."businessId"=${ctx.business.id}
        FOR UPDATE OF po
      ), saved AS (
        UPDATE public."ProjectPurchaseOrder" po SET "status"=${status},"orderedAt"=CASE WHEN ${status}='SENT' THEN NOW() ELSE po."orderedAt" END,"updatedAt"=NOW()
        FROM target WHERE po."id"=target."id" AND (
          (target."oldStatus"='DRAFT' AND ${status} IN ('APPROVED','CANCELLED')) OR
          (target."oldStatus"='APPROVED' AND ${status} IN ('SENT','CANCELLED'))
        )
        RETURNING po."id",po."purchaseOrderNumber",po."status",CAST(po."totalKobo" AS TEXT) AS "totalKobo"
      ), audited AS (
        INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
        SELECT ${auditId},${ctx.business.id},NULL,'STRUCTURAL_PURCHASE_ORDER_STATUS_UPDATED','ProjectPurchaseOrder',saved."id",
          jsonb_build_object('purchaseOrderNumber',saved."purchaseOrderNumber",'projectReference',target."reference",
            'from',target."oldStatus",'to',saved."status",'updatedBy',${ctx.email}),NOW()
        FROM saved JOIN target ON TRUE RETURNING "id"
      )
      SELECT saved.* FROM saved JOIN audited ON TRUE
    `;
    if (!rows.length) return NextResponse.json({ error: "Purchase order not found or this status transition is not allowed." }, { status: 409 });
    return NextResponse.json({ purchaseOrder: rows[0] });
  } catch (error) {
    console.error("Structural purchase order update failed", error);
    return NextResponse.json({ error: "Unable to update purchase order." }, { status: 500 });
  }
}
