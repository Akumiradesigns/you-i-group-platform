import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getBusinessForSlug } from "@/lib/auth/business-access";

export const dynamic = "force-dynamic";
function clean(value: unknown, max: number) { return typeof value === "string" ? value.trim().slice(0, max) : ""; }
function quantity(value: unknown) {
  const raw = String(value ?? "").trim();
  if (!/^\d+(?:\.\d{1,3})?$/.test(raw)) throw new Error("Quantity must have up to three decimal places.");
  const [whole, fraction = ""] = raw.split(".");
  const milli = BigInt(whole) * 1000n + BigInt((fraction + "000").slice(0, 3));
  if (milli <= 0n || milli > 2147483647n) throw new Error("Quantity must be greater than zero.");
  return Number(milli);
}
function rate(value: unknown) {
  const raw = String(value ?? "").trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) throw new Error("Enter a valid unit rate in naira.");
  const [whole, fraction = ""] = raw.split(".");
  const amount = BigInt(whole) * 100n + BigInt((fraction + "00").slice(0, 2));
  if (amount < 0n || amount > 9000000000000000n) throw new Error("Unit rate is outside the supported range.");
  return amount;
}
function total(qtyMilli: number, unitRateKobo: bigint) { return ((BigInt(qtyMilli) * unitRateKobo + 500n) / 1000n).toString(); }
async function context() {
  const access = await getBusinessForSlug("structural");
  if (!access.ok) return { error: NextResponse.json({ error: access.error }, { status: access.status }) };
  if (access.business.role === "STAFF") return { error: NextResponse.json({ error: "Only Structural administrators can manage supplier quotations." }, { status: 403 }) };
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
    const quotes = await ctx.sql`
      SELECT q."id",q."billItemId",q."supplierName",q."supplierPhone",q."quoteReference",q."description",q."unit",
        q."quantityMilli",CAST(q."unitRateKobo" AS TEXT) AS "unitRateKobo",CAST(q."totalKobo" AS TEXT) AS "totalKobo",
        q."status",q."quotedAt",q."validUntil",q."notes",i."description" AS "billItemDescription"
      FROM public."ProjectSupplierQuote" q
      LEFT JOIN public."ProjectBillOfQuantityItem" i ON i."id"=q."billItemId"
      WHERE q."serviceRequestId"=${projectId}
      ORDER BY q."quotedAt" DESC,q."createdAt" DESC LIMIT 500
    `;
    return NextResponse.json({ quotes }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Structural supplier quotes GET failed", error);
    return NextResponse.json({ error: "Unable to load supplier quotations." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const ctx = await context(); if ("error" in ctx) return ctx.error;
    const body = await request.json();
    const projectId = clean(body.projectId, 120), billItemId = clean(body.billItemId, 120) || null;
    const supplierName = clean(body.supplierName, 180), supplierPhone = clean(body.supplierPhone, 40) || null;
    const quoteReference = clean(body.quoteReference, 120) || null, description = clean(body.description, 240), unit = clean(body.unit, 40);
    const notes = clean(body.notes, 3000) || null;
    if (!projectId || !supplierName || !description || !unit) return NextResponse.json({ error: "Enter the project, supplier, item description and unit." }, { status: 400 });
    const qtyMilli = quantity(body.quantity), unitRateKobo = rate(body.unitRateNaira), totalKobo = total(qtyMilli, unitRateKobo);
    const quotedAtRaw = clean(body.quotedAt, 40), validUntilRaw = clean(body.validUntil, 40);
    const quotedAt = quotedAtRaw ? new Date(quotedAtRaw) : new Date();
    const validUntil = validUntilRaw ? new Date(validUntilRaw) : null;
    if (Number.isNaN(quotedAt.getTime()) || (validUntil && Number.isNaN(validUntil.getTime()))) return NextResponse.json({ error: "Enter valid quotation dates." }, { status: 400 });
    const id = "sq_" + randomUUID(), auditId = randomUUID();
    const rows = await ctx.sql`
      WITH project AS (
        SELECT sr."id",sr."reference" FROM public."ServiceRequest" sr
        WHERE sr."id"=${projectId} AND sr."businessId"=${ctx.business.id}
          AND (${billItemId}::text IS NULL OR EXISTS (
            SELECT 1 FROM public."ProjectBillOfQuantityItem" i
            JOIN public."ProjectBillOfQuantities" b ON b."id"=i."billOfQuantitiesId"
            WHERE i."id"=${billItemId} AND b."serviceRequestId"=sr."id"
          ))
        FOR UPDATE
      ), saved AS (
        INSERT INTO public."ProjectSupplierQuote"
          ("id","serviceRequestId","billItemId","supplierName","supplierPhone","quoteReference","description","unit",
           "quantityMilli","unitRateKobo","totalKobo","status","quotedAt","validUntil","notes","createdAt","updatedAt")
        SELECT ${id},project."id",${billItemId},${supplierName},${supplierPhone},${quoteReference},${description},${unit},
          ${qtyMilli},${unitRateKobo},${totalKobo},'RECEIVED',${quotedAt},${validUntil},${notes},NOW(),NOW()
        FROM project
        RETURNING "id","serviceRequestId","billItemId","supplierName","supplierPhone","quoteReference","description","unit",
          "quantityMilli",CAST("unitRateKobo" AS TEXT) AS "unitRateKobo",CAST("totalKobo" AS TEXT) AS "totalKobo",
          "status","quotedAt","validUntil","notes"
      ), audited AS (
        INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
        SELECT ${auditId},${ctx.business.id},NULL,'STRUCTURAL_SUPPLIER_QUOTE_RECORDED','ProjectSupplierQuote',saved."id",
          jsonb_build_object('projectReference',project."reference",'supplier',saved."supplierName",'totalKobo',saved."totalKobo",'recordedBy',${ctx.email}),NOW()
        FROM saved JOIN project ON TRUE RETURNING "id"
      )
      SELECT saved.* FROM saved JOIN audited ON TRUE
    `;
    if (!rows.length) return NextResponse.json({ error: "Project or selected BOQ item was not found in Structural." }, { status: 404 });
    return NextResponse.json({ quote: rows[0] }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && /quantity|unit rate/.test(error.message)) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Structural supplier quote create failed", error);
    return NextResponse.json({ error: "Unable to record supplier quotation." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const ctx = await context(); if ("error" in ctx) return ctx.error;
    const body = await request.json(), quoteId = clean(body.quoteId, 120), status = clean(body.status, 30);
    if (!quoteId || !["RECEIVED","UNDER_REVIEW","SELECTED","NOT_SELECTED","EXPIRED"].includes(status)) return NextResponse.json({ error: "Choose a valid quotation status." }, { status: 400 });
    const auditId = randomUUID();
    const rows = await ctx.sql`
      WITH target AS (
        SELECT q."id",sr."reference",q."status" AS "oldStatus" FROM public."ProjectSupplierQuote" q
        JOIN public."ServiceRequest" sr ON sr."id"=q."serviceRequestId"
        WHERE q."id"=${quoteId} AND sr."businessId"=${ctx.business.id}
        FOR UPDATE OF q
      ), saved AS (
        UPDATE public."ProjectSupplierQuote" q SET "status"=${status},"updatedAt"=NOW()
        FROM target WHERE q."id"=target."id"
        RETURNING q."id",q."status",q."supplierName",CAST(q."totalKobo" AS TEXT) AS "totalKobo"
      ), audited AS (
        INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
        SELECT ${auditId},${ctx.business.id},NULL,'STRUCTURAL_SUPPLIER_QUOTE_STATUS_UPDATED','ProjectSupplierQuote',saved."id",
          jsonb_build_object('projectReference',target."reference",'supplier',saved."supplierName",'from',target."oldStatus",'to',saved."status",'updatedBy',${ctx.email}),NOW()
        FROM saved JOIN target ON TRUE RETURNING "id"
      )
      SELECT saved.* FROM saved JOIN audited ON TRUE
    `;
    if (!rows.length) return NextResponse.json({ error: "Supplier quotation not found in Structural." }, { status: 404 });
    return NextResponse.json({ quote: rows[0] });
  } catch (error) {
    console.error("Structural supplier quote update failed", error);
    return NextResponse.json({ error: "Unable to update quotation status." }, { status: 500 });
  }
}
