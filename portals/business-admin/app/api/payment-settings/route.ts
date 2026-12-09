import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { auth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const allowedSlugs = new Set(["management", "sweep-feet", "autos", "structural"]);

async function context() {
  const { data } = await auth.getSession();
  const email = data?.user?.email?.toLowerCase() || "";
  const allowedEmails = [...(process.env.PORTAL_ADMIN_EMAILS || "").split(","), ...(process.env.PORTAL_GROUP_ADMIN_EMAILS || "").split(",")]
    .map(value => value.trim().toLowerCase()).filter(Boolean);
  const slug = process.env.PORTAL_BUSINESS_SLUG || "";
  if (!email || !allowedEmails.includes(email)) return { response: NextResponse.json({ error: "Not authorised." }, { status: 403 }) };
  if (!allowedSlugs.has(slug)) return { response: NextResponse.json({ error: "This business portal is not configured for payment settings." }, { status: 403 }) };
  if (!process.env.DATABASE_URL) return { response: NextResponse.json({ error: "Database is not configured." }, { status: 500 }) };
  const sql = neon(process.env.DATABASE_URL);
  const rows = await sql`SELECT "id", "name" FROM public."Business" WHERE "slug" = ${slug} AND "isActive" = true LIMIT 1`;
  if (!rows.length) return { response: NextResponse.json({ error: "Business not found." }, { status: 404 }) };
  return { sql, businessId: String(rows[0].id), businessName: String(rows[0].name) };
}

export async function GET() {
  try {
    const ctx = await context();
    if ("response" in ctx) return ctx.response;
    const rows = await ctx.sql`SELECT "bankTransferEnabled", "bankName", "bankAccountName", "bankAccountNumber", "flutterwaveEnabled" FROM public."BusinessPaymentSettings" WHERE "businessId" = ${ctx.businessId} LIMIT 1`;
    const row = rows[0];
    return NextResponse.json({
      businessName: ctx.businessName,
      bankTransferEnabled: row?.bankTransferEnabled === true,
      bankName: row?.bankName || "",
      bankAccountName: row?.bankAccountName || "",
      bankAccountNumber: row?.bankAccountNumber || "",
      flutterwaveEnabled: row?.flutterwaveEnabled === true
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Payment settings load failed", error);
    return NextResponse.json({ error: "Payment settings are not available yet. The payment-settings database migration must be applied first." }, { status: 503 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const ctx = await context();
    if ("response" in ctx) return ctx.response;
    const body = await request.json();
    const bankName = typeof body.bankName === "string" ? body.bankName.trim().slice(0, 120) : "";
    const bankAccountName = typeof body.bankAccountName === "string" ? body.bankAccountName.trim().slice(0, 160) : "";
    const bankAccountNumber = typeof body.bankAccountNumber === "string" ? body.bankAccountNumber.replace(/\\s/g, "").slice(0, 20) : "";
    const enable = body.bankTransferEnabled === true;
    if (enable && (!bankName || !bankAccountName || !/^\\d{10}$/.test(bankAccountNumber))) {
      return NextResponse.json({ error: "Enter the bank name, account name and a valid 10-digit account number before enabling transfers." }, { status: 400 });
    }
    await ctx.sql`INSERT INTO public."BusinessPaymentSettings" ("id", "businessId", "bankTransferEnabled", "bankName", "bankAccountName", "bankAccountNumber", "flutterwaveEnabled", "createdAt", "updatedAt")
      VALUES (${"bps_" + crypto.randomUUID()}, ${ctx.businessId}, ${enable}, ${bankName || null}, ${bankAccountName || null}, ${bankAccountNumber || null}, false, NOW(), NOW())
      ON CONFLICT ("businessId") DO UPDATE SET "bankTransferEnabled" = EXCLUDED."bankTransferEnabled", "bankName" = EXCLUDED."bankName", "bankAccountName" = EXCLUDED."bankAccountName", "bankAccountNumber" = EXCLUDED."bankAccountNumber", "updatedAt" = NOW()`;
    return NextResponse.json({ success: true, message: "Bank-transfer settings saved. They will be available at checkout after the database migration and checkout update are deployed." });
  } catch (error) {
    console.error("Payment settings save failed", error);
    return NextResponse.json({ error: "Unable to save payment settings. Confirm the payment-settings migration has been applied." }, { status: 503 });
  }
}
