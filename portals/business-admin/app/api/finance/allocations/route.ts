import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { getBusinessAccess } from "@/lib/auth/business-access";

export const runtime = "nodejs";
const clean = (value: unknown) => typeof value === "string" ? value.trim() : "";
class AllocationInputError extends Error {}
function toKobo(value: unknown) {
  const raw = clean(value);
  if (!/^\\d+(?:\\.\\d{1,2})?$/.test(raw)) throw new AllocationInputError("Enter a valid amount with no more than two decimal places.");
  const [whole, fraction = ""] = raw.split(".");
  const amount = BigInt(whole) * 100n + BigInt((fraction + "00").slice(0, 2));
  if (amount <= 0n) throw new AllocationInputError("Allocation amount must be greater than zero.");
  return amount.toString();
}
export async function POST(request: Request) {
  try {
    const access = await getBusinessAccess();
    if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
    const slug = clean(new URL(request.url).searchParams.get("business"));
    const business = access.access.businesses.find(item => item.slug === slug);
    if (!business) return NextResponse.json({ error: "You do not have access to this business." }, { status: 403 });
    if (business.role === "STAFF") return NextResponse.json({ error: "Only a business administrator or group administrator can allocate repayments." }, { status: 403 });
    if (!process.env.DATABASE_URL) return NextResponse.json({ error: "Database is not configured." }, { status: 500 });
    const body = await request.json() as Record<string, unknown>;
    const creditEntryId = clean(body.creditEntryId);
    const repaymentEntryId = clean(body.repaymentEntryId);
    if (!creditEntryId || !repaymentEntryId || creditEntryId === repaymentEntryId) {
      throw new AllocationInputError("Select one credit invoice and one repayment.");
    }
    const amount = toKobo(body.amount);
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      SELECT * FROM public.allocate_finance_credit(
        ${"alloc_" + randomUUID()},${business.id},${creditEntryId},${repaymentEntryId},
        ${amount}::bigint,${access.access.email}
      )
    `;
    if (!rows.length) throw new Error("Allocation was not recorded.");
    return NextResponse.json({ allocation: rows[0] }, { status: 201 });
  } catch (error) {
    if (error instanceof AllocationInputError) return NextResponse.json({ error: error.message }, { status: 400 });
    const message = error instanceof Error ? error.message : "";
    const safeMessages = [
      "Choose a valid credit invoice in this business",
      "Choose a valid repayment in this business",
      "Credit and repayment currencies must match",
      "Allocation exceeds the outstanding balance on this credit invoice",
      "Allocation exceeds the unallocated amount of this repayment",
      "Allocation amount must be greater than zero"
    ];
    const safe = safeMessages.find(item => message.includes(item));
    if (safe) return NextResponse.json({ error: safe }, { status: 400 });
    console.error("Finance credit allocation failed", error);
    return NextResponse.json({ error: "Unable to allocate this repayment right now." }, { status: 500 });
  }
}
