import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getBusinessForSlug } from "@/lib/auth/business-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function context(slug: string) {
  const access = await getBusinessForSlug(slug);
  if (!access.ok) return { response: NextResponse.json({ error: access.error }, { status: access.status }) };
  if (!access.access.isGroupAdmin && access.business.role !== "BUSINESS_ADMIN") return { response: NextResponse.json({ error: "Only a business administrator or Group Owner can manage payment settings and verify transfers." }, { status: 403 }) };
  if (!process.env.DATABASE_URL) return { response: NextResponse.json({ error: "Database is not configured." }, { status: 500 }) };
  return {
    sql: neon(process.env.DATABASE_URL),
    businessId: access.business.id,
    businessName: access.business.name,
    businessSlug: access.business.slug,
  };
}

export async function GET(request: NextRequest) {
  try {
    const slug = request.nextUrl.searchParams.get("business")?.trim() || "";
    if (!slug) return NextResponse.json({ error: "Choose a business workspace first." }, { status: 400 });
    const ctx = await context(slug);
    if ("response" in ctx) return ctx.response;
    const rows = await ctx.sql`SELECT "bankTransferEnabled", "bankName", "bankAccountName", "bankAccountNumber", "flutterwaveEnabled" FROM public."BusinessPaymentSettings" WHERE "businessId" = ${ctx.businessId} LIMIT 1`;
    const row = rows[0];
    return NextResponse.json({
      businessSlug: ctx.businessSlug,
      businessName: ctx.businessName,
      bankTransferEnabled: row?.bankTransferEnabled === true,
      bankName: row?.bankName || "",
      bankAccountName: row?.bankAccountName || "",
      bankAccountNumber: row?.bankAccountNumber || "",
      flutterwaveEnabled: row?.flutterwaveEnabled === true,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Payment settings load failed", error);
    return NextResponse.json({ error: "Payment settings are not available yet. Apply the payment-settings migration before enabling this feature." }, { status: 503 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const slug = typeof body.businessSlug === "string" ? body.businessSlug.trim() : "";
    if (!slug) return NextResponse.json({ error: "Choose a business workspace first." }, { status: 400 });
    const ctx = await context(slug);
    if ("response" in ctx) return ctx.response;

    const bankName = typeof body.bankName === "string" ? body.bankName.trim().slice(0, 120) : "";
    const bankAccountName = typeof body.bankAccountName === "string" ? body.bankAccountName.trim().slice(0, 160) : "";
    const bankAccountNumber = typeof body.bankAccountNumber === "string" ? body.bankAccountNumber.replace(/\s/g, "").slice(0, 20) : "";
    const enable = body.bankTransferEnabled === true;
    if (enable && (!bankName || !bankAccountName || !/^\d{10}$/.test(bankAccountNumber))) {
      return NextResponse.json({ error: "Enter the bank name, account name and a valid 10-digit account number before enabling transfers." }, { status: 400 });
    }

    await ctx.sql`INSERT INTO public."BusinessPaymentSettings" ("id", "businessId", "bankTransferEnabled", "bankName", "bankAccountName", "bankAccountNumber", "flutterwaveEnabled", "createdAt", "updatedAt")
      VALUES (${"bps_" + crypto.randomUUID()}, ${ctx.businessId}, ${enable}, ${bankName || null}, ${bankAccountName || null}, ${bankAccountNumber || null}, false, NOW(), NOW())
      ON CONFLICT ("businessId") DO UPDATE SET "bankTransferEnabled" = EXCLUDED."bankTransferEnabled", "bankName" = EXCLUDED."bankName", "bankAccountName" = EXCLUDED."bankAccountName", "bankAccountNumber" = EXCLUDED."bankAccountNumber", "updatedAt" = NOW()`;
    return NextResponse.json({ success: true, message: "Bank-transfer settings saved for " + ctx.businessName + "." });
  } catch (error) {
    console.error("Payment settings save failed", error);
    return NextResponse.json({ error: "Unable to save payment settings. Confirm the payment-settings migration has been applied." }, { status: 503 });
  }
}
