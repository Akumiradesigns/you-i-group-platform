import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getBusinessForSlug } from "@/lib/auth/business-access";

export const dynamic = "force-dynamic";
function clean(value: unknown, max: number) { return typeof value === "string" ? value.trim().slice(0, max) : ""; }
function parseQuantity(value: unknown) {
  const raw = String(value ?? "").trim();
  if (!/^\d+(?:\.\d{1,3})?$/.test(raw)) throw new Error("Enter a quantity with up to three decimal places.");
  const [whole, fraction = ""] = raw.split(".");
  const milli = BigInt(whole) * 1000n + BigInt((fraction + "000").slice(0, 3));
  if (milli <= 0n || milli > 2147483647n) throw new Error("Quantity must be greater than zero.");
  return Number(milli);
}
function parseRate(value: unknown) {
  const raw = String(value ?? "").trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) throw new Error("Enter a valid unit rate in naira (up to two decimal places).");
  const [whole, fraction = ""] = raw.split(".");
  const kobo = BigInt(whole) * 100n + BigInt((fraction + "00").slice(0, 2));
  if (kobo < 0n || kobo > 9000000000000000n) throw new Error("Unit rate is outside the supported range.");
  return kobo;
}
function lineTotal(quantityMilli: number, unitRateKobo: bigint) {
  return ((BigInt(quantityMilli) * unitRateKobo + 500n) / 1000n).toString();
}
async function context() {
  const access = await getBusinessForSlug("structural");
  if (!access.ok) return { error: NextResponse.json({ error: access.error }, { status: access.status }) };
  if (access.business.role === "STAFF") return { error: NextResponse.json({ error: "Only Structural administrators can manage bills of quantities." }, { status: 403 }) };
  if (!process.env.DATABASE_URL) return { error: NextResponse.json({ error: "Database is not configured." }, { status: 500 }) };
  return { business: access.business, email: access.access.email, sql: neon(process.env.DATABASE_URL) };
}
async function projectExists(sql: ReturnType<typeof neon>, projectId: string, businessId: string) {
  const rows = await sql`SELECT "id" FROM public."ServiceRequest" WHERE "id"=${projectId} AND "businessId"=${businessId} LIMIT 1`;
  return rows.length > 0;
}
async function ensureDraftBoq(sql: ReturnType<typeof neon>, projectId: string) {
  const id = "boq_" + randomUUID();
  await sql`INSERT INTO public."ProjectBillOfQuantities" ("id","serviceRequestId","revision","status","totalKobo","createdAt","updatedAt")
    VALUES (${id},${projectId},1,'DRAFT',0,NOW(),NOW()) ON CONFLICT ("serviceRequestId","revision") DO NOTHING`;
  const rows = await sql`SELECT "id","status" FROM public."ProjectBillOfQuantities" WHERE "serviceRequestId"=${projectId} AND "revision"=1 LIMIT 1`;
  return rows[0] || null;
}

export async function GET(request: NextRequest) {
  try {
    const ctx = await context(); if ("error" in ctx) return ctx.error;
    const projectId = clean(request.nextUrl.searchParams.get("projectId"), 120);
    if (!projectId) return NextResponse.json({ error: "Project is required." }, { status: 400 });
    if (!(await projectExists(ctx.sql, projectId, ctx.business.id))) return NextResponse.json({ error: "Project not found in Structural." }, { status: 404 });
    const headers = await ctx.sql`SELECT "id","revision","status","notes",CAST("totalKobo" AS TEXT) AS "totalKobo","createdAt","updatedAt"
      FROM public."ProjectBillOfQuantities" WHERE "serviceRequestId"=${projectId} ORDER BY "revision" DESC LIMIT 1`;
    if (!headers.length) return NextResponse.json({ bill: null, items: [] }, { headers: { "Cache-Control": "private, no-store" } });
    const bill = headers[0];
    const items = await ctx.sql`SELECT "id","itemCode","description","unit","quantityMilli",CAST("unitRateKobo" AS TEXT) AS "unitRateKobo",CAST("lineTotalKobo" AS TEXT) AS "lineTotalKobo","sortOrder","notes"
      FROM public."ProjectBillOfQuantityItem" WHERE "billOfQuantitiesId"=${bill.id} ORDER BY "sortOrder","createdAt"`;
    return NextResponse.json({ bill, items }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Structural BOQ GET failed", error);
    return NextResponse.json({ error: "Unable to load the bill of quantities." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const ctx = await context(); if ("error" in ctx) return ctx.error;
    const body = await request.json();
    const projectId = clean(body.projectId, 120), description = clean(body.description, 240), unit = clean(body.unit, 40);
    const itemCode = clean(body.itemCode, 80) || null, notes = clean(body.notes, 2000) || null;
    if (!projectId || !description || !unit) return NextResponse.json({ error: "Enter an item description and unit." }, { status: 400 });
    const quantityMilli = parseQuantity(body.quantity);
    const unitRate = parseRate(body.unitRateNaira);
    const total = lineTotal(quantityMilli, unitRate);
    if (!(await projectExists(ctx.sql, projectId, ctx.business.id))) return NextResponse.json({ error: "Project not found in Structural." }, { status: 404 });
    const boq = await ensureDraftBoq(ctx.sql, projectId);
    if (!boq || boq.status !== "DRAFT") return NextResponse.json({ error: "This bill is no longer a draft. Create a new revision before changing its items." }, { status: 409 });
    const id = "boqi_" + randomUUID(), auditId = randomUUID();
    const rows = await ctx.sql`
      WITH target AS (
        SELECT "id" FROM public."ProjectBillOfQuantities" WHERE "id"=${boq.id} AND "status"='DRAFT' FOR UPDATE
      ), saved AS (
        INSERT INTO public."ProjectBillOfQuantityItem"
          ("id","billOfQuantitiesId","itemCode","description","unit","quantityMilli","unitRateKobo","lineTotalKobo","sortOrder","notes","createdAt","updatedAt")
        SELECT ${id},target."id",${itemCode},${description},${unit},${quantityMilli},${unitRate},${total},
          COALESCE((SELECT MAX("sortOrder")+1 FROM public."ProjectBillOfQuantityItem" WHERE "billOfQuantitiesId"=target."id"),0),${notes},NOW(),NOW()
        FROM target
        RETURNING "id","billOfQuantitiesId","itemCode","description","unit","quantityMilli",CAST("unitRateKobo" AS TEXT) AS "unitRateKobo",CAST("lineTotalKobo" AS TEXT) AS "lineTotalKobo","sortOrder","notes"
      ), summed AS (
        UPDATE public."ProjectBillOfQuantities" b SET "totalKobo"=b."totalKobo"+${total}::bigint,"updatedAt"=NOW()
        FROM saved WHERE b."id"=saved."billOfQuantitiesId" RETURNING b."id"
      ), audited AS (
        INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
        SELECT ${auditId},${ctx.business.id},NULL,'STRUCTURAL_BOQ_ITEM_CREATED','ProjectBillOfQuantityItem',saved."id",
          jsonb_build_object('description',saved."description",'lineTotalKobo',saved."lineTotalKobo",'createdBy',${ctx.email}),NOW()
        FROM saved JOIN summed ON TRUE RETURNING "id"
      )
      SELECT saved.* FROM saved JOIN audited ON TRUE
    `;
    if (!rows.length) return NextResponse.json({ error: "This bill is no longer editable." }, { status: 409 });
    return NextResponse.json({ item: rows[0] }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && /quantity|unit rate/.test(error.message)) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Structural BOQ item create failed", error);
    return NextResponse.json({ error: "Unable to add the bill item." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const ctx = await context(); if ("error" in ctx) return ctx.error;
    const body = await request.json();
    const action = clean(body.action, 20);
    if (action === "status") {
      const projectId = clean(body.projectId, 120), status = clean(body.status, 20), notes = clean(body.notes, 4000) || null;
      if (!projectId || !["SUBMITTED","APPROVED","REJECTED","DRAFT"].includes(status)) return NextResponse.json({ error: "Choose a valid bill status." }, { status: 400 });
      if (!(await projectExists(ctx.sql, projectId, ctx.business.id))) return NextResponse.json({ error: "Project not found in Structural." }, { status: 404 });
      const auditId = randomUUID();
      const rows = await ctx.sql`
        WITH target AS (
          SELECT b."id",b."status" AS "oldStatus",sr."reference" FROM public."ProjectBillOfQuantities" b
          JOIN public."ServiceRequest" sr ON sr."id"=b."serviceRequestId"
          WHERE b."serviceRequestId"=${projectId} AND sr."businessId"=${ctx.business.id}
          ORDER BY b."revision" DESC LIMIT 1 FOR UPDATE OF b
        ), saved AS (
          UPDATE public."ProjectBillOfQuantities" b SET "status"=${status},"notes"=COALESCE(${notes},b."notes"),"updatedAt"=NOW()
          FROM target WHERE b."id"=target."id"
            AND (target."oldStatus"='DRAFT' OR (${status}='DRAFT' AND target."oldStatus"='REJECTED') OR target."oldStatus"=${status})
          RETURNING b."id",b."status",CAST(b."totalKobo" AS TEXT) AS "totalKobo"
        ), audited AS (
          INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
          SELECT ${auditId},${ctx.business.id},NULL,'STRUCTURAL_BOQ_STATUS_CHANGED','ProjectBillOfQuantities',saved."id",
            jsonb_build_object('projectReference',target."reference",'status',saved."status",'updatedBy',${ctx.email}),NOW()
          FROM saved JOIN target ON TRUE RETURNING "id"
        )
        SELECT saved.* FROM saved JOIN audited ON TRUE
      `;
      if (!rows.length) return NextResponse.json({ error: "A draft bill can be submitted; submitted bills can be approved or rejected; rejected bills can be returned to draft." }, { status: 409 });
      return NextResponse.json({ bill: rows[0] });
    }

    const itemId = clean(body.itemId, 120), description = clean(body.description, 240), unit = clean(body.unit, 40);
    const itemCode = clean(body.itemCode, 80) || null, notes = clean(body.notes, 2000) || null;
    if (!itemId || !description || !unit) return NextResponse.json({ error: "Enter an item description and unit." }, { status: 400 });
    const quantityMilli = parseQuantity(body.quantity), unitRate = parseRate(body.unitRateNaira), total = lineTotal(quantityMilli, unitRate), auditId = randomUUID();
    const rows = await ctx.sql`
      WITH target AS (
        SELECT i."id",i."billOfQuantitiesId",i."lineTotalKobo" AS "oldTotal",b."status",sr."reference"
        FROM public."ProjectBillOfQuantityItem" i
        JOIN public."ProjectBillOfQuantities" b ON b."id"=i."billOfQuantitiesId"
        JOIN public."ServiceRequest" sr ON sr."id"=b."serviceRequestId"
        WHERE i."id"=${itemId} AND sr."businessId"=${ctx.business.id}
        FOR UPDATE OF i,b
      ), saved AS (
        UPDATE public."ProjectBillOfQuantityItem" i
        SET "itemCode"=${itemCode},"description"=${description},"unit"=${unit},"quantityMilli"=${quantityMilli},
            "unitRateKobo"=${unitRate},"lineTotalKobo"=${total},"notes"=${notes},"updatedAt"=NOW()
        FROM target WHERE i."id"=target."id" AND target."status"='DRAFT'
        RETURNING i."id",i."billOfQuantitiesId",i."itemCode",i."description",i."unit",i."quantityMilli",
          CAST(i."unitRateKobo" AS TEXT) AS "unitRateKobo",CAST(i."lineTotalKobo" AS TEXT) AS "lineTotalKobo",i."sortOrder",i."notes"
      ), summed AS (
        UPDATE public."ProjectBillOfQuantities" b SET "totalKobo"=b."totalKobo"+(${total}::bigint-target."oldTotal"),"updatedAt"=NOW()
        FROM saved JOIN target ON target."id"=saved."id"
        WHERE b."id"=saved."billOfQuantitiesId" RETURNING b."id"
      ), audited AS (
        INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
        SELECT ${auditId},${ctx.business.id},NULL,'STRUCTURAL_BOQ_ITEM_UPDATED','ProjectBillOfQuantityItem',saved."id",
          jsonb_build_object('description',saved."description",'lineTotalKobo',saved."lineTotalKobo",'updatedBy',${ctx.email}),NOW()
        FROM saved JOIN summed ON TRUE RETURNING "id"
      )
      SELECT saved.* FROM saved JOIN audited ON TRUE
    `;
    if (!rows.length) return NextResponse.json({ error: "Bill item not found or its bill is no longer a draft." }, { status: 409 });
    return NextResponse.json({ item: rows[0] });
  } catch (error) {
    if (error instanceof Error && /quantity|unit rate/.test(error.message)) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Structural BOQ update failed", error);
    return NextResponse.json({ error: "Unable to update the bill of quantities." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const ctx = await context(); if ("error" in ctx) return ctx.error;
    const itemId = clean(request.nextUrl.searchParams.get("itemId"), 120);
    if (!itemId) return NextResponse.json({ error: "Bill item is required." }, { status: 400 });
    const auditId = randomUUID();
    const rows = await ctx.sql`
      WITH target AS (
        SELECT i."id",i."billOfQuantitiesId",i."lineTotalKobo",b."status",sr."reference"
        FROM public."ProjectBillOfQuantityItem" i
        JOIN public."ProjectBillOfQuantities" b ON b."id"=i."billOfQuantitiesId"
        JOIN public."ServiceRequest" sr ON sr."id"=b."serviceRequestId"
        WHERE i."id"=${itemId} AND sr."businessId"=${ctx.business.id}
        FOR UPDATE OF i,b
      ), removed AS (
        DELETE FROM public."ProjectBillOfQuantityItem" i USING target
        WHERE i."id"=target."id" AND target."status"='DRAFT'
        RETURNING i."id",i."billOfQuantitiesId"
      ), summed AS (
        UPDATE public."ProjectBillOfQuantities" b SET "totalKobo"=GREATEST(0,b."totalKobo"-target."lineTotalKobo"),"updatedAt"=NOW()
        FROM removed JOIN target ON target."id"=removed."id"
        WHERE b."id"=removed."billOfQuantitiesId" RETURNING b."id"
      ), audited AS (
        INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
        SELECT ${auditId},${ctx.business.id},NULL,'STRUCTURAL_BOQ_ITEM_DELETED','ProjectBillOfQuantityItem',removed."id",
          jsonb_build_object('projectReference',target."reference",'deletedBy',${ctx.email}),NOW()
        FROM removed JOIN target ON TRUE JOIN summed ON TRUE RETURNING "id"
      )
      SELECT removed."id" FROM removed JOIN audited ON TRUE
    `;
    if (!rows.length) return NextResponse.json({ error: "Bill item not found or its bill is no longer a draft." }, { status: 409 });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Structural BOQ item delete failed", error);
    return NextResponse.json({ error: "Unable to remove the bill item." }, { status: 500 });
  }
}
