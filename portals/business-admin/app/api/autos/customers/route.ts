import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getBusinessForSlug } from "@/lib/auth/business-access";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function context() {
  const access = await getBusinessForSlug("autos");
  if (!access.ok) return { response: NextResponse.json({error:access.error},{status:access.status}) } as const;
  if (!process.env.DATABASE_URL) return { response: NextResponse.json({error:"Database is not configured."},{status:500}) } as const;
  const sql=neon(process.env.DATABASE_URL);
  const rows=await sql`SELECT id FROM public.companies WHERE slug='you-and-i-autos' AND is_active=true LIMIT 1`;
  if(!rows.length) return {response:NextResponse.json({error:"Autos data source is not provisioned."},{status:503})} as const;
  return {sql,companyId:String(rows[0].id),role:access.business.role} as const;
}
const clean=(v:unknown,max=500)=>typeof v==="string"?v.trim().slice(0,max):"";
export async function GET(){
 try{
  const c=await context();if("response" in c)return c.response;
  const rows=await c.sql`SELECT id,full_name,phone,email,address,customer_type,created_at FROM public.autos_customers WHERE company_id=${c.companyId} ORDER BY created_at DESC LIMIT 1000`;
  return NextResponse.json({customers:rows});
 }catch(e){console.error("Unified Autos customers GET",e);return NextResponse.json({error:"Could not load Autos customers."},{status:500});}
}
export async function POST(req:NextRequest){
 try{
  const c=await context();if("response" in c)return c.response;
  if(c.role==="STAFF")return NextResponse.json({error:"Only an Autos administrator or Group Owner can add customers."},{status:403});
  const b=await req.json(),name=clean(b.fullName,160),phone=clean(b.phone,40);
  if(!name||!phone)return NextResponse.json({error:"Customer full name and phone number are required."},{status:400});
  const rows=await c.sql`INSERT INTO public.autos_customers(company_id,full_name,phone,email,address,customer_type,notes)
    VALUES(${c.companyId},${name},${phone},${clean(b.email,160)||null},${clean(b.address,1000)||null},'individual',${clean(b.notes,2000)||null}) RETURNING id,full_name,phone`;
  return NextResponse.json({customer:rows[0]},{status:201});
 }catch(e){console.error("Unified Autos customer create failed",e);return NextResponse.json({error:"Customer could not be saved."},{status:500});}
}
