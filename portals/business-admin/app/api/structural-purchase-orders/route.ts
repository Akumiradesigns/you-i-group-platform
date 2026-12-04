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
          'receivedQuantityMilli',i."receivedQuantityMilli",'acceptedQuantityMilli',i."acceptedQuantityMilli"
        ) ORDER BY i."createdAt") FILTER (WHERE i."id" IS NOT NULL),'[]'::jsonb) AS items
      FROM public."ProjectPurchaseOrder" po
      LEFT JOIN public."ProjectPurchaseOrderItem" i ON i."purchaseOrderId"=po."id"
      WHERE po."serviceRequestId"=${projectId}
      GROUP BY po."id"
      ORDER BY po."createdAt" DESC LIMIT 200
    `;
    const receipts = await ctx.sql`
      SELECT gr."id",gr."receiptReference",gr."deliveryNoteNumber",gr."receivedByEmail",gr."notes",gr."receivedAt",
        COALESCE(jsonb_agg(jsonb_build_object('id',gri."id",'purchaseOrderItemId',gri."purchaseOrderItemId",
          'quantityMilli',gri."quantityMilli",'acceptedQuantityMilli',gri."acceptedQuantityMilli",'condition',gri."condition",'notes',gri."notes") ORDER BY gri."createdAt")
          FILTER (WHERE gri."id" IS NOT NULL),'[]'::jsonb) AS items
      FROM public."ProjectGoodsReceipt" gr
      LEFT JOIN public."ProjectGoodsReceiptItem" gri ON gri."goodsReceiptId"=gr."id"
      JOIN public."ProjectPurchaseOrder" po ON po."id"=gr."purchaseOrderId"
      WHERE po."serviceRequestId"=${projectId}
      GROUP BY gr."id" ORDER BY gr."receivedAt" DESC LIMIT 300
    `;
    return NextResponse.json({ orders, receipts }, { headers: { "Cache-Control": "private, no-store" } });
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

export async function PUT(request: NextRequest) {
  try {
    const ctx = await context(); if ("error" in ctx) return ctx.error;
    const body = await request.json();
    const orderId = clean(body.orderId, 120);
    const receiptReference = clean(body.receiptReference, 120) || null;
    const deliveryNoteNumber = clean(body.deliveryNoteNumber, 120) || null;
    const notes = clean(body.notes, 3000) || null;
    const receivedAtRaw = clean(body.receivedAt, 40);
    const receivedAt = receivedAtRaw ? new Date(receivedAtRaw) : new Date();
    const rawLines = Array.isArray(body.items) ? body.items : [];
    const items = rawLines.map((line: any) => ({
      purchaseOrderItemId: clean(line?.purchaseOrderItemId, 120),
      quantityMilli: (() => {
        const raw = String(line?.quantity ?? "").trim();
        if (!/^\d+(?:\.\d{1,3})?$/.test(raw)) return 0;
        const [whole, fraction = ""] = raw.split(".");
        const value = BigInt(whole) * 1000n + BigInt((fraction + "000").slice(0, 3));
        return value > 0n && value <= 2147483647n ? Number(value) : 0;
      })(),
      acceptedQuantityMilli: (() => {
        const raw = String(line?.acceptedQuantity ?? "0").trim();
        if (!/^\d+(?:\.\d{1,3})?$/.test(raw)) return -1;
        const [whole, fraction = ""] = raw.split(".");
        const value = BigInt(whole) * 1000n + BigInt((fraction + "000").slice(0, 3));
        return value >= 0n && value <= 2147483647n ? Number(value) : -1;
      })(),
      condition: clean(line?.condition, 20) || "GOOD",
      notes: clean(line?.notes, 1000) || null
    }));
    if (!orderId || !items.length || items.length > 100 || items.some((item: any) => !item.purchaseOrderItemId || item.quantityMilli <= 0 || item.acceptedQuantityMilli < 0 || item.acceptedQuantityMilli > item.quantityMilli || !["GOOD","DAMAGED","SHORT","REJECTED"].includes(item.condition))) {
      return NextResponse.json({ error: "Select at least one purchase order line and enter a valid quantity and condition for each." }, { status: 400 });
    }
    if (new Set(items.map((item: any) => item.purchaseOrderItemId)).size !== items.length) return NextResponse.json({ error: "Each purchase order line can appear only once per receipt." }, { status: 400 });
    if (Number.isNaN(receivedAt.getTime())) return NextResponse.json({ error: "Enter a valid goods receipt date." }, { status: 400 });
    const id = "gr_" + randomUUID(), auditId = randomUUID();
    const payload = JSON.stringify(items);
    const rows = await ctx.sql`
      WITH requested AS (
        SELECT * FROM jsonb_to_recordset(${payload}::jsonb)
          AS x("purchaseOrderItemId" text,"quantityMilli" integer,"acceptedQuantityMilli" integer,"condition" text,"notes" text)
      ), target_order AS MATERIALIZED (
        SELECT po."id",po."purchaseOrderNumber",po."status" FROM public."ProjectPurchaseOrder" po
        JOIN public."ServiceRequest" sr ON sr."id"=po."serviceRequestId"
        WHERE po."id"=${orderId} AND sr."businessId"=${ctx.business.id}
        FOR UPDATE OF po
      ), target_items AS MATERIALIZED (
        SELECT i."id",i."purchaseOrderId",i."quantityMilli" AS "orderedQuantity",
          i."receivedQuantityMilli" AS "alreadyReceived",r."quantityMilli",r."acceptedQuantityMilli",r."condition",r."notes"
        FROM requested r
        JOIN public."ProjectPurchaseOrderItem" i ON i."id"=r."purchaseOrderItemId"
        JOIN target_order po ON po."id"=i."purchaseOrderId"
        FOR UPDATE OF i
      ), validation AS (
        SELECT COUNT(*)::int AS "foundCount",COUNT(*) FILTER (WHERE "quantityMilli" <= ("orderedQuantity"-"alreadyReceived") AND "acceptedQuantityMilli" <= "quantityMilli")::int AS "validCount"
        FROM target_items
      ), saved AS (
        INSERT INTO public."ProjectGoodsReceipt"
          ("id","purchaseOrderId","receiptReference","deliveryNoteNumber","receivedByEmail","notes","receivedAt","createdAt")
        SELECT ${id},po."id",${receiptReference},${deliveryNoteNumber},${ctx.email},${notes},${receivedAt},NOW()
        FROM target_order po CROSS JOIN validation v
        WHERE po."status" IN ('SENT','PARTIALLY_RECEIVED')
          AND v."foundCount"=(SELECT COUNT(*) FROM requested)
          AND v."validCount"=v."foundCount"
        RETURNING "id","purchaseOrderId","receiptReference","deliveryNoteNumber","receivedByEmail","notes","receivedAt"
      ), updated_items AS (
        UPDATE public."ProjectPurchaseOrderItem" i
        SET "receivedQuantityMilli"=i."receivedQuantityMilli"+t."quantityMilli","acceptedQuantityMilli"=i."acceptedQuantityMilli"+t."acceptedQuantityMilli","updatedAt"=NOW()
        FROM target_items t CROSS JOIN saved s
        WHERE i."id"=t."id"
        RETURNING i."id"
      ), saved_lines AS (
        INSERT INTO public."ProjectGoodsReceiptItem"
          ("id","goodsReceiptId","purchaseOrderItemId","quantityMilli","acceptedQuantityMilli","condition","notes","createdAt")
        SELECT 'gri_' || md5(random()::text || clock_timestamp()::text || t."id"),s."id",t."id",t."quantityMilli",t."acceptedQuantityMilli",t."condition",t."notes",NOW()
        FROM target_items t CROSS JOIN saved s JOIN updated_items u ON u."id"=t."id"
        RETURNING "id"
      ), order_status AS (
        UPDATE public."ProjectPurchaseOrder" po
        SET "status"=CASE WHEN NOT EXISTS (
          SELECT 1 FROM public."ProjectPurchaseOrderItem" i
          WHERE i."purchaseOrderId"=po."id" AND i."receivedQuantityMilli"<i."quantityMilli"
        ) THEN 'RECEIVED' ELSE 'PARTIALLY_RECEIVED' END,"updatedAt"=NOW()
        FROM saved s CROSS JOIN (SELECT COUNT(*) FROM saved_lines) receipt_lines
        WHERE po."id"=s."purchaseOrderId"
        RETURNING po."id",po."status"
      ), audited AS (
        INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
        SELECT ${auditId},${ctx.business.id},NULL,'STRUCTURAL_GOODS_RECEIPT_RECORDED','ProjectGoodsReceipt',saved."id",
          jsonb_build_object('purchaseOrderNumber',target_order."purchaseOrderNumber",'receiptReference',saved."receiptReference",
            'lineCount',(SELECT COUNT(*) FROM saved_lines),'newOrderStatus',order_status."status",'receivedBy',${ctx.email}),NOW()
        FROM saved CROSS JOIN target_order JOIN order_status ON order_status."id"=saved."purchaseOrderId"
        RETURNING "id"
      )
      SELECT saved.*,order_status."status" AS "purchaseOrderStatus",(SELECT COUNT(*) FROM saved_lines)::int AS "lineCount"
      FROM saved JOIN order_status ON order_status."id"=saved."purchaseOrderId" JOIN audited ON TRUE
    `;
    if (!rows.length) return NextResponse.json({ error: "Goods were not received. Check that the order is sent, all lines belong to it, and quantities do not exceed the remaining ordered amounts." }, { status: 409 });
    return NextResponse.json({ receipt: rows[0] }, { status: 201 });
  } catch (error) {
    console.error("Structural goods receipt create failed", error);
    return NextResponse.json({ error: "Unable to record goods received." }, { status: 500 });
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
