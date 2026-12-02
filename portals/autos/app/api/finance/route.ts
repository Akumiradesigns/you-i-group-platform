import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { auth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const clean = (v: unknown) => typeof v === "string" ? v.trim() : "";
async function context() {
  const { data } = await auth.getSession();
  const email = data?.user?.email?.toLowerCase() || "";
  const allowed = (process.env.AUTOS_ADMIN_EMAILS || "").split(",").map(v => v.trim().toLowerCase()).filter(Boolean);
  if (!email || !allowed.includes(email)) return { error: NextResponse.json({ error: "Not authorised." }, { status: 403 }) };
  if (!process.env.DATABASE_URL) return { error: NextResponse.json({ error: "Database is not configured." }, { status: 500 }) };
  const sql = neon(process.env.DATABASE_URL);
  const companies = await sql`SELECT id FROM public.companies WHERE slug='you-and-i-autos' AND is_active=true LIMIT 1`;
  if (!companies.length) return { error: NextResponse.json({ error: "Autos company is not provisioned." }, { status: 500 }) };
  return { sql, companyId: String(companies[0].id) };
}
const toAmount = (value: unknown) => {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 999999999999999) throw new Error("Enter a valid amount greater than zero.");
  return amount;
};

export async function GET() {
  try {
    const c = await context(); if ("error" in c) return c.error;
    const [manual, sales, monthlyManual, monthlySales] = await Promise.all([
      c.sql`SELECT id,entry_type AS "entryType",category,counterparty AS "clientName",description,amount_ngn::text AS amount,"entry_date" AS "entryDate",payment_method AS "paymentMethod",reference,source,vehicle_id AS "vehicleId" FROM public.autos_finance_entries WHERE company_id=${c.companyId} ORDER BY entry_date DESC LIMIT 500`,
      c.sql`SELECT id,make,model,"year" AS model_year,"saleDate" AS "entryDate",COALESCE("soldPriceKobo","priceKobo")::numeric/100 AS amount,"purchaseCostKobo"::numeric/100 AS "purchaseCost" FROM public."Vehicle" WHERE "businessId"=${c.companyId} AND "isActive"=true AND availability='SOLD'::"VehicleAvailability" ORDER BY "saleDate" DESC NULLS LAST LIMIT 500`,
      c.sql`SELECT TO_CHAR(DATE_TRUNC('month',entry_date),'YYYY-MM') AS month,COALESCE(SUM(amount_ngn) FILTER (WHERE entry_type='INCOME'),0)::text AS income,COALESCE(SUM(amount_ngn) FILTER (WHERE entry_type='EXPENSE'),0)::text AS expenses FROM public.autos_finance_entries WHERE company_id=${c.companyId} GROUP BY DATE_TRUNC('month',entry_date)`,
      c.sql`SELECT TO_CHAR(DATE_TRUNC('month',COALESCE("saleDate","updatedAt")),'YYYY-MM') AS month,COALESCE(SUM(COALESCE("soldPriceKobo","priceKobo"))/100,0)::text AS sales,COALESCE(SUM("purchaseCostKobo")/100,0)::text AS cost FROM public."Vehicle" WHERE "businessId"=${c.companyId} AND "isActive"=true AND availability='SOLD'::"VehicleAvailability" GROUP BY DATE_TRUNC('month',COALESCE("saleDate","updatedAt"))`
    ]);
    const months = new Map<string,{month:string;income:string;expenses:string;vehicleSales:string;vehicleCosts:string}>();
    for (const row of monthlyManual) months.set(String(row.month),{month:String(row.month),income:String(row.income),expenses:String(row.expenses),vehicleSales:"0",vehicleCosts:"0"});
    for (const row of monthlySales) {
      const key=String(row.month), prior=months.get(key)||{month:key,income:"0",expenses:"0",vehicleSales:"0",vehicleCosts:"0"};
      prior.vehicleSales=String(row.sales); prior.vehicleCosts=String(row.cost); months.set(key,prior);
    }
    const entries = [
      ...manual.map((x:any)=>({...x,kind:"TRANSACTION"})),
      ...sales.map((x:any)=>({id:"vehicle-sale-"+x.id,entryType:"INCOME",category:"Vehicle sale",clientName:null,description:x.model_year+" "+x.make+" "+x.model+" — vehicle sale",amount:x.amount,entryDate:x.entryDate,source:"VEHICLE_SALE",vehicleId:x.id,purchaseCost:x.purchaseCost,kind:"VEHICLE_SALE"}))
    ].sort((a:any,b:any)=>new Date(b.entryDate||0).getTime()-new Date(a.entryDate||0).getTime()).slice(0,500);
    return NextResponse.json({entries,monthly:[...months.values()].sort((a,b)=>b.month.localeCompare(a.month)),sales:sales.length});
  } catch (error) {
    console.error("Autos finance load failed",error);
    return NextResponse.json({error:"Unable to load Autos financial records."},{status:500});
  }
}

export async function POST(request: Request) {
  try {
    const c=await context(); if ("error" in c) return c.error;
    const body=await request.json(), entryType=clean(body.entryType);
    if (!["INCOME","EXPENSE"].includes(entryType)) throw new Error("Choose income or expense.");
    const description=clean(body.description); if(!description) throw new Error("Enter a description.");
    const date=body.entryDate?new Date(body.entryDate):new Date(); if(Number.isNaN(date.getTime())) throw new Error("Enter a valid date.");
    const amount=toAmount(body.amountNaira), vehicleId=clean(body.vehicleId)||null;
    if(vehicleId){const found=await c.sql`SELECT id FROM public."Vehicle" WHERE id=${vehicleId} AND "businessId"=${c.companyId} LIMIT 1`;if(!found.length)throw new Error("Selected vehicle was not found.");}
    const rows=await c.sql`INSERT INTO public.autos_finance_entries(id,company_id,vehicle_id,entry_type,category,counterparty,description,amount_ngn,entry_date,payment_method,reference) VALUES(${"autos_"+crypto.randomUUID().replace(/-/g,"")},${c.companyId},${vehicleId},${entryType},${clean(body.category)||"General"},${clean(body.clientName)||null},${description},${amount},${date},${clean(body.paymentMethod)||null},${clean(body.reference)||null}) RETURNING id`;
    return NextResponse.json({id:rows[0].id},{status:201});
  } catch(error) { return NextResponse.json({error:error instanceof Error?error.message:"Unable to save transaction."},{status:400}); }
}
