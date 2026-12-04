import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { getBusinessAccess } from "@/lib/auth/business-access";

export const runtime = "nodejs";
class FinanceInputError extends Error {}
type EntryType = "REVENUE_RECOGNIZED" | "CASH_RECEIPT" | "CREDIT_ISSUED" | "CREDIT_REPAYMENT" | "DIRECT_COST" | "EXPENSE" | "SUPPLIER_PAYMENT" | "TALENT_PAYOUT";
const allowed = new Set<EntryType>(["REVENUE_RECOGNIZED","CASH_RECEIPT","CREDIT_ISSUED","CREDIT_REPAYMENT","DIRECT_COST","EXPENSE","SUPPLIER_PAYMENT","TALENT_PAYOUT"]);
const clean = (value: unknown) => typeof value === "string" ? value.trim() : "";
function amountKobo(value: unknown) {
  const raw = clean(value);
  if (!raw || !/^\\d+(?:\\.\\d{1,2})?$/.test(raw)) throw new FinanceInputError("Enter a valid amount with no more than two decimal places.");
  const [whole, fraction = ""] = raw.split(".");
  const amount = BigInt(whole) * 100n + BigInt((fraction + "00").slice(0, 2));
  if (amount <= 0n) throw new FinanceInputError("Amount must be greater than zero.");
  return amount.toString();
}
function dateValue(value: unknown) {
  if (value === undefined || value === null || value === "") return new Date();
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) throw new FinanceInputError("Enter a valid transaction date.");
  return date;
}
async function context(request: Request) {
  const access = await getBusinessAccess();
  if (!access.ok) return { response: NextResponse.json({ error: access.error }, { status: access.status }) };
  const slug = clean(new URL(request.url).searchParams.get("business"));
  if (!slug) return { response: NextResponse.json({ error: "Select a business workspace." }, { status: 400 }) };
  const business = access.access.businesses.find(item => item.slug === slug);
  if (!business) return { response: NextResponse.json({ error: "You do not have access to this business." }, { status: 403 }) };
  if (!process.env.DATABASE_URL) return { response: NextResponse.json({ error: "Database is not configured." }, { status: 500 }) };
  return { sql: neon(process.env.DATABASE_URL), business, email: access.access.email };
}
export async function GET(request: Request) {
  try {
    const ctx = await context(request);
    if ("response" in ctx) return ctx.response;
    const entries = await ctx.sql`SELECT "id","entryType",CAST("amountKobo" AS TEXT) AS "amountKobo","currency","description","customerName","customerPhone","supplierName","reference","paymentMethod","status","occurredAt","dueAt","relatedEntityType","relatedEntityId","notes" FROM public."FinanceEntry" WHERE "businessId"=${ctx.business.id} ORDER BY "occurredAt" DESC,"createdAt" DESC LIMIT 500`;
    const credits = await ctx.sql`
      SELECT f."id",f."description",f."customerName",f."customerPhone",f."reference",f."currency",
        f."occurredAt",CAST(f."amountKobo" AS TEXT) AS "amountKobo",
        COALESCE(SUM(a."amountKobo"),0)::text AS "allocatedKobo",
        (f."amountKobo"-COALESCE(SUM(a."amountKobo"),0))::text AS "outstandingKobo"
      FROM public."FinanceEntry" f
      LEFT JOIN public."FinanceCreditAllocation" a ON a."creditEntryId"=f."id"
      WHERE f."businessId"=${ctx.business.id} AND f."entryType"='CREDIT_ISSUED'
      GROUP BY f."id" ORDER BY f."occurredAt" DESC LIMIT 500
    `;
    const repayments = await ctx.sql`
      SELECT f."id",f."description",f."customerName",f."customerPhone",f."reference",f."currency",
        f."occurredAt",CAST(f."amountKobo" AS TEXT) AS "amountKobo",
        COALESCE(SUM(a."amountKobo"),0)::text AS "allocatedKobo",
        (f."amountKobo"-COALESCE(SUM(a."amountKobo"),0))::text AS "unallocatedKobo"
      FROM public."FinanceEntry" f
      LEFT JOIN public."FinanceCreditAllocation" a ON a."repaymentEntryId"=f."id"
      WHERE f."businessId"=${ctx.business.id} AND f."entryType"='CREDIT_REPAYMENT'
      GROUP BY f."id" ORDER BY f."occurredAt" DESC LIMIT 500
    `;
    const allocations = await ctx.sql`
      SELECT a."id",a."creditEntryId",a."repaymentEntryId",CAST(a."amountKobo" AS TEXT) AS "amountKobo",a."createdAt",
        c."description" AS "creditDescription",r."description" AS "repaymentDescription"
      FROM public."FinanceCreditAllocation" a
      JOIN public."FinanceEntry" c ON c."id"=a."creditEntryId"
      JOIN public."FinanceEntry" r ON r."id"=a."repaymentEntryId"
      WHERE a."businessId"=${ctx.business.id}
      ORDER BY a."createdAt" DESC LIMIT 500
    `;
    const monthly = await ctx.sql`SELECT TO_CHAR(DATE_TRUNC('month',"occurredAt"),'YYYY-MM') AS month,
      COALESCE(SUM("amountKobo") FILTER (WHERE "entryType"='REVENUE_RECOGNIZED'),0)::text AS revenue,
      COALESCE(SUM("amountKobo") FILTER (WHERE "entryType" IN ('CASH_RECEIPT','CREDIT_REPAYMENT')),0)::text AS cashReceived,
      COALESCE(SUM("amountKobo") FILTER (WHERE "entryType"='CREDIT_ISSUED'),0)::text AS creditIssued,
      COALESCE(SUM("amountKobo") FILTER (WHERE "entryType" IN ('DIRECT_COST','EXPENSE','SUPPLIER_PAYMENT','TALENT_PAYOUT')),0)::text AS outflows
      FROM public."FinanceEntry" WHERE "businessId"=${ctx.business.id}
      GROUP BY DATE_TRUNC('month',"occurredAt") ORDER BY DATE_TRUNC('month',"occurredAt") DESC LIMIT 24`;
    return NextResponse.json({ business: { slug: ctx.business.slug, name: ctx.business.name }, entries, monthly, credits, repayments, allocations });
  } catch (error) {
    console.error("Finance ledger read failed", error);
    return NextResponse.json({ error: "Unable to load financial records." }, { status: 500 });
  }
}
export async function POST(request: Request) {
  try {
    const ctx = await context(request);
    if ("response" in ctx) return ctx.response;
    if (ctx.business.role === "STAFF") return NextResponse.json({ error: "Only a business administrator or group administrator can record financial entries." }, { status: 403 });
    const body = await request.json() as Record<string, unknown>;
    const currency = clean(body.currency) || "NGN";
    if (currency !== "NGN") throw new FinanceInputError("This ledger currently records Nigerian naira only. Other currencies must be converted and recorded separately.");
    const entryType = clean(body.entryType) as EntryType;
    if (!allowed.has(entryType)) throw new FinanceInputError("Choose a valid finance transaction type.");
    const description = clean(body.description);
    if (!description) throw new FinanceInputError("A transaction description is required.");
    const occurredAt = dateValue(body.occurredAt);
    const dueAt = body.dueAt ? dateValue(body.dueAt) : null;
    const id = "fin_" + randomUUID();
    const auditId = randomUUID();
    const customerName = clean(body.customerName).slice(0, 160) || null;
    const customerPhone = clean(body.customerPhone).slice(0, 40) || null;
    const supplierName = clean(body.supplierName).slice(0, 160) || null;
    const reference = clean(body.reference).slice(0, 120) || null;
    const paymentMethod = clean(body.paymentMethod).slice(0, 80) || null;
    const status = clean(body.status).slice(0, 40) || "RECORDED";
    const relatedEntityType = clean(body.relatedEntityType).slice(0, 80) || null;
    const relatedEntityId = clean(body.relatedEntityId).slice(0, 120) || null;
    const notes = clean(body.notes).slice(0, 4000) || null;
    const rows = await ctx.sql`
      WITH saved AS (
        INSERT INTO public."FinanceEntry"
          ("id","businessId","entryType","amountKobo","currency","description","customerName","customerPhone","supplierName","reference","paymentMethod","status","occurredAt","dueAt","relatedEntityType","relatedEntityId","notes")
        VALUES (${id},${ctx.business.id},${entryType},${amountKobo(body.amount)},${currency},${description.slice(0, 240)},${customerName},${customerPhone},${supplierName},${reference},${paymentMethod},${status},${occurredAt},${dueAt},${relatedEntityType},${relatedEntityId},${notes})
        RETURNING "id","businessId","entryType",CAST("amountKobo" AS TEXT) AS "amountKobo","currency","description","occurredAt"
      ),
      logged AS (
        INSERT INTO public."AuditLog"
          ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
        SELECT ${auditId},s."businessId",NULL,'FINANCE_ENTRY_CREATED','FinanceEntry',s."id",
          jsonb_build_object('entryType',s."entryType",'amountKobo',s."amountKobo",'description',s."description",'createdBy',${ctx.email}),NOW()
        FROM saved s
        RETURNING "entityId"
      )
      SELECT s."id",s."entryType",s."amountKobo",s."currency",s."description",s."occurredAt"
      FROM saved s INNER JOIN logged l ON l."entityId"=s."id"
    `;
    if (!rows.length) throw new Error("Unable to record the finance audit event.");
    return NextResponse.json({ entry: rows[0] }, { status: 201 });
  } catch (error) {
    if (error instanceof FinanceInputError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Finance entry save failed", error);
    return NextResponse.json({ error: "Unable to save this financial record right now." }, { status: 500 });
  }
}
