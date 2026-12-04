import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getBusinessForSlug } from "@/lib/auth/business-access";

export const dynamic = "force-dynamic";
const clean = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0,max) : "";
async function context() {
  const access = await getBusinessForSlug("structural");
  if (!access.ok) return { error: NextResponse.json({ error: access.error }, { status: access.status }) };
  if (access.business.role === "STAFF") return { error: NextResponse.json({ error: "Only Structural administrators can manage supplier returns." }, { status: 403 }) };
  if (!process.env.DATABASE_URL) return { error: NextResponse.json({ error: "Database is not configured." }, { status: 500 }) };
  return { business: access.business, email: access.access.email, sql: neon(process.env.DATABASE_URL) };
}
function milli(value: unknown) {
  const raw = String(value ?? "").trim();
  if (!/^\d+(?:\.\d{1,3})?$/.test(raw)) return 0;
  const [whole,fraction=""] = raw.split(".");
  const n = BigInt(whole)*1000n+BigInt((fraction+"000").slice(0,3));
  return n>0n && n<=2147483647n ? Number(n) : 0;
}
export async function GET(request: NextRequest) {
  try {
    const ctx=await context(); if("error" in ctx) return ctx.error;
    const projectId=clean(request.nextUrl.searchParams.get("projectId"),120);
    if(!projectId) return NextResponse.json({error:"Project is required."},{status:400});
    const rows=await ctx.sql`
      SELECT r."id",r."purchaseOrderId",r."returnReference",r."supplierName",r."status",r."reason",r."resolution",r."notes",r."createdByEmail",r."createdAt",
        po."purchaseOrderNumber",
        COALESCE(jsonb_agg(jsonb_build_object('id',i."id",'description',poi."description",'unit',poi."unit",'quantityMilli',i."quantityMilli",'notes',i."notes") ORDER BY i."createdAt")
          FILTER (WHERE i."id" IS NOT NULL),'[]'::jsonb) AS items
      FROM public."ProjectSupplierReturn" r
      JOIN public."ProjectPurchaseOrder" po ON po."id"=r."purchaseOrderId"
      JOIN public."ServiceRequest" sr ON sr."id"=po."serviceRequestId"
      LEFT JOIN public."ProjectSupplierReturnItem" i ON i."supplierReturnId"=r."id"
      LEFT JOIN public."ProjectPurchaseOrderItem" poi ON poi."id"=i."purchaseOrderItemId"
      WHERE sr."id"=${projectId} AND sr."businessId"=${ctx.business.id}
      GROUP BY r."id",po."purchaseOrderNumber" ORDER BY r."createdAt" DESC LIMIT 200
    `;
    return NextResponse.json({returns:rows},{headers:{"Cache-Control":"private, no-store"}});
  } catch(error) { console.error("Structural supplier returns GET failed",error); return NextResponse.json({error:"Unable to load supplier returns."},{status:500}); }
}
export async function POST(request: NextRequest) {
  try {
    const ctx=await context(); if("error" in ctx) return ctx.error;
    const body=await request.json();
    const orderId=clean(body.orderId,120), reason=clean(body.reason,1000), notes=clean(body.notes,3000)||null;
    const lines=Array.isArray(body.items)?body.items.map((v:any)=>({purchaseOrderItemId:clean(v?.purchaseOrderItemId,120),quantityMilli:milli(v?.quantity),notes:clean(v?.notes,1000)||null})): [];
    if(!orderId||!reason||!lines.length||lines.length>100||lines.some((x:any)=>!x.purchaseOrderItemId||x.quantityMilli<=0)) return NextResponse.json({error:"Choose a purchase order, explain the return reason and enter valid quantities."},{status:400});
    if(new Set(lines.map((x:any)=>x.purchaseOrderItemId)).size!==lines.length) return NextResponse.json({error:"Each purchase order line can appear only once."},{status:400});
    const id="sret_"+randomUUID(), reference="SR-"+randomUUID().replaceAll("-","").slice(0,10).toUpperCase(), auditId=randomUUID();
    const payload=JSON.stringify(lines);
    const rows=await ctx.sql`
      WITH requested AS (
        SELECT * FROM jsonb_to_recordset(${payload}::jsonb) AS x("purchaseOrderItemId" text,"quantityMilli" integer,"notes" text)
      ), target_order AS MATERIALIZED (
        SELECT po."id",po."supplierName",po."status",sr."reference" AS "projectReference"
        FROM public."ProjectPurchaseOrder" po JOIN public."ServiceRequest" sr ON sr."id"=po."serviceRequestId"
        WHERE po."id"=${orderId} AND sr."businessId"=${ctx.business.id}
        FOR UPDATE OF po
      ), target_items AS MATERIALIZED (
        SELECT poi."id",poi."purchaseOrderId",r."quantityMilli",r."notes",
          poi."receivedQuantityMilli"-poi."acceptedQuantityMilli"-
          COALESCE((SELECT SUM(ri."quantityMilli") FROM public."ProjectSupplierReturnItem" ri
            JOIN public."ProjectSupplierReturn" rr ON rr."id"=ri."supplierReturnId"
            WHERE ri."purchaseOrderItemId"=poi."id" AND rr."status"<>'CANCELLED'),0)::int AS "eligibleQuantity"
        FROM requested r JOIN public."ProjectPurchaseOrderItem" poi ON poi."id"=r."purchaseOrderItemId"
        JOIN target_order po ON po."id"=poi."purchaseOrderId"
        FOR UPDATE OF poi
      ), validation AS (
        SELECT COUNT(*)::int AS "foundCount",COUNT(*) FILTER(WHERE "quantityMilli"<="eligibleQuantity")::int AS "validCount"
        FROM target_items
      ), saved AS (
        INSERT INTO public."ProjectSupplierReturn"
          ("id","purchaseOrderId","returnReference","supplierName","status","reason","notes","createdByEmail","createdAt","updatedAt")
        SELECT ${id},po."id",${reference},po."supplierName",'DRAFT',${reason},${notes},${ctx.email},NOW(),NOW()
        FROM target_order po CROSS JOIN validation v
        WHERE po."status" IN ('SENT','PARTIALLY_RECEIVED','RECEIVED')
          AND v."foundCount"=(SELECT COUNT(*) FROM requested) AND v."validCount"=v."foundCount"
        RETURNING "id","purchaseOrderId","returnReference","supplierName","status","reason","createdByEmail","createdAt"
      ), saved_items AS (
        INSERT INTO public."ProjectSupplierReturnItem"
          ("id","supplierReturnId","purchaseOrderItemId","quantityMilli","notes","createdAt")
        SELECT 'sri_'||md5(random()::text||clock_timestamp()::text||t."id"),s."id",t."id",t."quantityMilli",t."notes",NOW()
        FROM target_items t CROSS JOIN saved s RETURNING "id"
      ), audited AS (
        INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
        SELECT ${auditId},${ctx.business.id},NULL,'STRUCTURAL_SUPPLIER_RETURN_CREATED','ProjectSupplierReturn',s."id",
          jsonb_build_object('returnReference',s."returnReference",'purchaseOrderId',s."purchaseOrderId",
            'supplier',s."supplierName",'itemCount',(SELECT COUNT(*) FROM saved_items),'createdBy',${ctx.email}),NOW()
        FROM saved s RETURNING "id"
      )
      SELECT s.* FROM saved s JOIN audited a ON TRUE
    `;
    if(!rows.length) return NextResponse.json({error:"Return quantities exceed delivered but unaccepted quantities, or the purchase order is not eligible."},{status:409});
    return NextResponse.json({supplierReturn:rows[0]},{status:201});
  } catch(error) { console.error("Structural supplier return POST failed",error); return NextResponse.json({error:"Unable to create supplier return."},{status:500}); }
}
export async function PATCH(request: NextRequest) {
  try {
    const ctx=await context(); if("error" in ctx) return ctx.error;
    const body=await request.json(), returnId=clean(body.returnId,120), status=clean(body.status,30), resolution=clean(body.resolution,2000)||null;
    if(!returnId||!["SENT","ACKNOWLEDGED","REPLACEMENT_PENDING","CREDIT_PENDING","CLOSED","CANCELLED"].includes(status)) return NextResponse.json({error:"Choose a valid supplier return update."},{status:400});
    const auditId=randomUUID();
    const rows=await ctx.sql`
      WITH target AS (
        SELECT r."id",r."status" AS "oldStatus",r."returnReference",sr."reference" AS "projectReference"
        FROM public."ProjectSupplierReturn" r
        JOIN public."ProjectPurchaseOrder" po ON po."id"=r."purchaseOrderId"
        JOIN public."ServiceRequest" sr ON sr."id"=po."serviceRequestId"
        WHERE r."id"=${returnId} AND sr."businessId"=${ctx.business.id}
        FOR UPDATE OF r
      ), saved AS (
        UPDATE public."ProjectSupplierReturn" r SET "status"=${status},"resolution"=COALESCE(${resolution},r."resolution"),"updatedAt"=NOW()
        FROM target t WHERE r."id"=t."id" AND (
          (t."oldStatus"='DRAFT' AND ${status} IN ('SENT','CANCELLED')) OR
          (t."oldStatus"='SENT' AND ${status} IN ('ACKNOWLEDGED','CANCELLED')) OR
          (t."oldStatus"='ACKNOWLEDGED' AND ${status} IN ('REPLACEMENT_PENDING','CREDIT_PENDING','CLOSED')) OR
          (t."oldStatus" IN ('REPLACEMENT_PENDING','CREDIT_PENDING') AND ${status}='CLOSED')
        )
        RETURNING r."id",r."returnReference",r."status",r."resolution"
      ), audited AS (
        INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
        SELECT ${auditId},${ctx.business.id},NULL,'STRUCTURAL_SUPPLIER_RETURN_UPDATED','ProjectSupplierReturn',s."id",
          jsonb_build_object('returnReference',s."returnReference",'from',t."oldStatus",'to',s."status",'resolution',s."resolution",'updatedBy',${ctx.email}),NOW()
        FROM saved s JOIN target t ON TRUE RETURNING "id"
      )
      SELECT s.* FROM saved s JOIN audited a ON TRUE
    `;
    if(!rows.length) return NextResponse.json({error:"Supplier return not found or this status transition is not allowed."},{status:409});
    return NextResponse.json({supplierReturn:rows[0]});
  } catch(error) { console.error("Structural supplier return update failed",error); return NextResponse.json({error:"Unable to update supplier return."},{status:500}); }
}
