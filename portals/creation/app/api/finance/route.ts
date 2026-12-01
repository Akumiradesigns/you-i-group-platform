import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { auth } from "@/lib/auth/server";

export const runtime = "nodejs";
const clean = (v: unknown) => typeof v === "string" ? v.trim() : "";
async function context() {
  const { data } = await auth.getSession();
  const email = data?.user?.email?.toLowerCase() || "";
  const allowed = (process.env.CREATION_ADMIN_EMAILS || "").split(",").map(v => v.trim().toLowerCase());
  if (!email || !allowed.includes(email)) return { error: NextResponse.json({ error: "Not authorised." }, { status: 403 }) };
  if (!process.env.DATABASE_URL) return { error: NextResponse.json({ error: "Database is not configured." }, { status: 500 }) };
  return { sql: neon(process.env.DATABASE_URL), businessId: "cuid_creation" };
}
const toKobo = (value: unknown) => {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0 || amount * 100 > Number.MAX_SAFE_INTEGER) throw new Error("Enter a valid amount greater than zero.");
  return BigInt(Math.round(amount * 100)).toString();
};

export async function GET() {
  try {
    const c = await context(); if ("error" in c) return c.error;
    const [entries, payments, monthlyManual, monthlyPayments] = await Promise.all([
      c.sql`SELECT "id","entryType","clientName","description",CAST("amountKobo" AS TEXT) AS "amountKobo","entryDate","paymentMethod","reference" FROM public."CreationFinanceEntry" WHERE "businessId"=${c.businessId} ORDER BY "entryDate" DESC LIMIT 500`,
      c.sql`SELECT p."id",o."customerName" AS "clientName",('Online order ' || o."reference") AS "description",CAST(p."amountKobo" AS TEXT) AS "amountKobo",COALESCE(p."verifiedAt",p."updatedAt") AS "entryDate",p."provider" AS "paymentMethod",p."providerReference" AS "reference" FROM public."Payment" p JOIN public."Order" o ON o."id"=p."orderId" WHERE o."businessId"=${c.businessId} AND p."status"='SUCCESSFUL' AND p."verifiedAt" IS NOT NULL ORDER BY COALESCE(p."verifiedAt",p."updatedAt") DESC LIMIT 500`,
      c.sql`SELECT TO_CHAR(DATE_TRUNC('month',"entryDate"),'YYYY-MM') AS month,COALESCE(SUM("amountKobo") FILTER (WHERE "entryType"='INCOME'),0)::text AS income,COALESCE(SUM("amountKobo") FILTER (WHERE "entryType"='EXPENSE'),0)::text AS expenses FROM public."CreationFinanceEntry" WHERE "businessId"=${c.businessId} GROUP BY DATE_TRUNC('month',"entryDate")`,
      c.sql`SELECT TO_CHAR(DATE_TRUNC('month',COALESCE(p."verifiedAt",p."updatedAt")),'YYYY-MM') AS month,COALESCE(SUM(p."amountKobo"),0)::text AS income FROM public."Payment" p JOIN public."Order" o ON o."id"=p."orderId" WHERE o."businessId"=${c.businessId} AND p."status"='SUCCESSFUL' AND p."verifiedAt" IS NOT NULL GROUP BY DATE_TRUNC('month',COALESCE(p."verifiedAt",p."updatedAt"))`
    ]);
    const monthMap = new Map<string,{month:string;income:string;expenses:string}>();
    for (const row of monthlyManual) monthMap.set(String(row.month),{month:String(row.month),income:String(row.income),expenses:String(row.expenses)});
    for (const row of monthlyPayments) {
      const key=String(row.month), prior=monthMap.get(key)||{month:key,income:"0",expenses:"0"};
      prior.income=(BigInt(prior.income)+BigInt(String(row.income))).toString(); monthMap.set(key,prior);
    }
    const combined=[...entries.map((x:any)=>({...x,source:"MANUAL"})),...payments.map((x:any)=>({...x,entryType:"INCOME",source:"ONLINE_PAYMENT"}))]
      .sort((a:any,b:any)=>new Date(b.entryDate).getTime()-new Date(a.entryDate).getTime()).slice(0,500);
    return NextResponse.json({entries:combined,monthly:[...monthMap.values()].sort((a,b)=>b.month.localeCompare(a.month))});
  } catch (error) {
    console.error("Creation finance load failed",error);
    return NextResponse.json({error:"Unable to load financial records."},{status:500});
  }
}

export async function POST(request: Request) {
  try {
    const c=await context(); if ("error" in c) return c.error;
    const body=await request.json(), entryType=clean(body.entryType);
    if (!["INCOME","EXPENSE"].includes(entryType)) throw new Error("Choose income or expense.");
    const description=clean(body.description); if(!description) throw new Error("Enter a description.");
    const date=body.entryDate?new Date(body.entryDate):new Date(); if(Number.isNaN(date.getTime())) throw new Error("Enter a valid date.");
    const rows=await c.sql`INSERT INTO public."CreationFinanceEntry" ("id","businessId","entryType","clientName","description","amountKobo","entryDate","paymentMethod","reference") VALUES (${"creation_fin_"+randomUUID()},${c.businessId},${entryType},${clean(body.clientName)||null},${description},${toKobo(body.amountNaira)},${date},${clean(body.paymentMethod)||null},${clean(body.reference)||null}) RETURNING "id"`;
    return NextResponse.json({id:rows[0].id},{status:201});
  } catch(error) { return NextResponse.json({error:error instanceof Error?error.message:"Unable to save transaction."},{status:400}); }
}
