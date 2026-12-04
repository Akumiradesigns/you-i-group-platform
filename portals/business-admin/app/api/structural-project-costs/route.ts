import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getBusinessForSlug } from "@/lib/auth/business-access";

export const dynamic = "force-dynamic";

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
function toKobo(value: unknown) {
  const raw = String(value ?? "").trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) throw new Error("Enter a valid amount in naira (up to two decimal places).");
  const [whole, fraction = ""] = raw.split(".");
  const amount = BigInt(whole) * 100n + BigInt((fraction + "00").slice(0, 2));
  if (amount <= 0n) throw new Error("Cost amount must be greater than zero.");
  return amount.toString();
}
async function context() {
  const access = await getBusinessForSlug("structural");
  if (!access.ok) return { error: NextResponse.json({ error: access.error }, { status: access.status }) };
  if (access.business.role === "STAFF") return { error: NextResponse.json({ error: "Only Structural administrators can manage project costs." }, { status: 403 }) };
  if (!process.env.DATABASE_URL) return { error: NextResponse.json({ error: "Database is not configured." }, { status: 500 }) };
  return { business: access.business, email: access.access.email, sql: neon(process.env.DATABASE_URL) };
}

export async function GET(request: NextRequest) {
  try {
    const ctx = await context();
    if ("error" in ctx) return ctx.error;
    const projectId = clean(request.nextUrl.searchParams.get("projectId"), 120);
    if (!projectId) return NextResponse.json({ error: "Project is required." }, { status: 400 });
    const project = await ctx.sql`SELECT "id" FROM public."ServiceRequest" WHERE "id"=${projectId} AND "businessId"=${ctx.business.id} LIMIT 1`;
    if (!project.length) return NextResponse.json({ error: "Project not found in Structural." }, { status: 404 });
    const costs = await ctx.sql`
      SELECT "id","entryType","description","supplierName","reference","status","occurredAt","notes",
        CAST("amountKobo" AS TEXT) AS "amountKobo"
      FROM public."FinanceEntry"
      WHERE "businessId"=${ctx.business.id} AND "relatedEntityType"='ServiceRequest' AND "relatedEntityId"=${projectId}
        AND "entryType" IN ('DIRECT_COST','EXPENSE','SUPPLIER_PAYMENT','TALENT_PAYOUT')
      ORDER BY "occurredAt" DESC,"createdAt" DESC LIMIT 500
    `;
    return NextResponse.json({ costs }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Structural project costs read failed", error);
    return NextResponse.json({ error: "Unable to load project costs." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const ctx = await context();
    if ("error" in ctx) return ctx.error;
    const body = await request.json();
    const projectId = clean(body.projectId, 120);
    const entryType = clean(body.entryType, 40);
    const description = clean(body.description, 240);
    const supplierName = clean(body.supplierName, 160) || null;
    const reference = clean(body.reference, 120) || null;
    const notes = clean(body.notes, 4000) || null;
    const occurredAtRaw = clean(body.occurredAt, 40);
    const allowed = ["DIRECT_COST","EXPENSE","SUPPLIER_PAYMENT"];
    if (!projectId || !allowed.includes(entryType) || !description) {
      return NextResponse.json({ error: "Choose a project, cost category and description." }, { status: 400 });
    }
    let amount: string;
    try { amount = toKobo(body.amountNaira); }
    catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid amount." }, { status: 400 }); }
    const occurredAt = occurredAtRaw ? new Date(occurredAtRaw) : new Date();
    if (Number.isNaN(occurredAt.getTime())) return NextResponse.json({ error: "Enter a valid cost date." }, { status: 400 });
    const id = "fin_" + randomUUID();
    const auditId = randomUUID();
    const rows = await ctx.sql`
      WITH project AS (
        SELECT "id","reference" FROM public."ServiceRequest"
        WHERE "id"=${projectId} AND "businessId"=${ctx.business.id} FOR UPDATE
      ), saved AS (
        INSERT INTO public."FinanceEntry"
          ("id","businessId","entryType","amountKobo","currency","description","supplierName","reference","status","occurredAt","relatedEntityType","relatedEntityId","notes","createdAt","updatedAt")
        SELECT ${id},${ctx.business.id},${entryType},${amount},'NGN',${description},${supplierName},${reference},'RECORDED',${occurredAt},'ServiceRequest',project."id",${notes},NOW(),NOW()
        FROM project RETURNING "id","entryType","description","supplierName","reference","status","occurredAt","notes",CAST("amountKobo" AS TEXT) AS "amountKobo"
      ), audited AS (
        INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
        SELECT ${auditId},${ctx.business.id},NULL,'STRUCTURAL_PROJECT_COST_RECORDED','FinanceEntry',saved."id",
          jsonb_build_object('projectReference',project."reference",'entryType',saved."entryType",'amountKobo',saved."amountKobo",'recordedBy',${ctx.email}),NOW()
        FROM saved CROSS JOIN project RETURNING "id"
      )
      SELECT saved.* FROM saved INNER JOIN audited ON TRUE
    `;
    if (!rows.length) return NextResponse.json({ error: "Project not found in Structural." }, { status: 404 });
    return NextResponse.json({ cost: rows[0] }, { status: 201 });
  } catch (error) {
    console.error("Structural project cost create failed", error);
    return NextResponse.json({ error: "Unable to record project cost." }, { status: 500 });
  }
}
