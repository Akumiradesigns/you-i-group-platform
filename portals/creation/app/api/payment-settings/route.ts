import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { auth } from "@/lib/auth/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function context() {
  const { data } = await auth.getSession();
  const email = data?.user?.email?.toLowerCase() || "";
  const allowed = (process.env.CREATION_ADMIN_EMAILS || "").split(",").map(v => v.trim().toLowerCase()).filter(Boolean);
  if (!email || !allowed.includes(email)) return { response: NextResponse.json({ error: "Not authorised." }, { status: 403 }) };
  if (!process.env.DATABASE_URL) return { response: NextResponse.json({ error: "Database is not configured." }, { status: 500 }) };
  const sql = neon(process.env.DATABASE_URL);
  const rows = await sql`SELECT "id" FROM public."Business" WHERE "slug" = 'creation' AND "isActive" = true LIMIT 1`;
  if (!rows.length) return { response: NextResponse.json({ error: "You & I Creation business record was not found." }, { status: 404 }) };
  return { sql, businessId: String(rows[0].id) };
}
export async function GET() {
  try {
    const c = await context(); if ("response" in c) return c.response;
    const rows = await c.sql`SELECT "bankTransferEnabled","bankName","bankAccountName","bankAccountNumber","flutterwaveEnabled" FROM public."BusinessPaymentSettings" WHERE "businessId"=${c.businessId} LIMIT 1`;
    const r = rows[0];
    return NextResponse.json({ businessName:"You & I Creation", bankTransferEnabled:r?.bankTransferEnabled===true, bankName:r?.bankName||"", bankAccountName:r?.bankAccountName||"", bankAccountNumber:r?.bankAccountNumber||"", flutterwaveEnabled:r?.flutterwaveEnabled===true }, { headers: { "Cache-Control":"no-store" } });
  } catch (error) {
    console.error("Creation payment settings load failed",error);
    return NextResponse.json({error:"Payment settings are unavailable until the payment-settings database migration is applied."},{status:503});
  }
}
export async function PUT(request:NextRequest) {
  try {
    const c=await context(); if("response" in c) return c.response;
    const b=await request.json();
    const bankName=typeof b.bankName==="string"?b.bankName.trim().slice(0,120):"";
    const bankAccountName=typeof b.bankAccountName==="string"?b.bankAccountName.trim().slice(0,160):"";
    const bankAccountNumber=typeof b.bankAccountNumber==="string"?b.bankAccountNumber.replace(/\s/g,"").slice(0,20):"";
    const enabled=b.bankTransferEnabled===true;
    if(enabled&&(!bankName||!bankAccountName||!/^\d{10}$/.test(bankAccountNumber))) return NextResponse.json({error:"Enter the bank name, account name and a valid 10-digit account number before enabling transfers."},{status:400});
    await c.sql`INSERT INTO public."BusinessPaymentSettings" ("id","businessId","bankTransferEnabled","bankName","bankAccountName","bankAccountNumber","flutterwaveEnabled","createdAt","updatedAt") VALUES (${"bps_"+crypto.randomUUID()},${c.businessId},${enabled},${bankName||null},${bankAccountName||null},${bankAccountNumber||null},false,NOW(),NOW()) ON CONFLICT ("businessId") DO UPDATE SET "bankTransferEnabled"=EXCLUDED."bankTransferEnabled","bankName"=EXCLUDED."bankName","bankAccountName"=EXCLUDED."bankAccountName","bankAccountNumber"=EXCLUDED."bankAccountNumber","updatedAt"=NOW()`;
    return NextResponse.json({success:true,message:"Bank-transfer settings saved. Checkout will display them after the migration and checkout update are deployed."});
  } catch(error) {
    console.error("Creation payment settings save failed",error);
    return NextResponse.json({error:"Unable to save settings. Confirm the payment-settings migration has been applied."},{status:503});
  }
}
