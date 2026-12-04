import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getBusinessForSlug } from "@/lib/auth/business-access";
export const runtime="nodejs";
export const dynamic="force-dynamic";
async function context(){
 const access=await getBusinessForSlug("autos");
 if(!access.ok)return {response:NextResponse.json({error:access.error},{status:access.status})} as const;
 if(!process.env.DATABASE_URL)return {response:NextResponse.json({error:"Database is not configured."},{status:500})} as const;
 const sql=neon(process.env.DATABASE_URL),rows=await sql`SELECT id FROM public.companies WHERE slug='you-and-i-autos' AND is_active=true LIMIT 1`;
 if(!rows.length)return {response:NextResponse.json({error:"Autos data source is not provisioned."},{status:503})} as const;
 return {sql,companyId:String(rows[0].id),role:access.business.role} as const;
}
const clean=(v:unknown,max=500)=>typeof v==="string"?v.trim().slice(0,max):"";
const kinds=["purchase","clearing","transport","repairs","inspection","documentation","commission","other"];
export async function GET(req:NextRequest){
 try{
  const c=await context();if("response" in c)return c.response;
  const vehicleId=clean(req.nextUrl.searchParams.get("vehicleId"),128);
  const rows=vehicleId?await c.sql`SELECT x.id,x.vehicle_id AS "vehicleId",x.cost_type AS "costType",x.supplier,x.description,x.amount_ngn::text AS amount,x.cost_date AS "costDate",x.reference,v.make,v.model,v.model_year AS "modelYear" FROM public.autos_vehicle_costs x JOIN public.autos_vehicles v ON v.id=x.vehicle_id AND v.company_id=x.company_id WHERE x.company_id=${c.companyId} AND x.vehicle_id=${vehicleId} ORDER BY x.cost_date DESC`:await c.sql`SELECT x.id,x.vehicle_id AS "vehicleId",x.cost_type AS "costType",x.supplier,x.description,x.amount_ngn::text AS amount,x.cost_date AS "costDate",x.reference,v.make,v.model,v.model_year AS "modelYear" FROM public.autos_vehicle_costs x JOIN public.autos_vehicles v ON v.id=x.vehicle_id AND v.company_id=x.company_id WHERE x.company_id=${c.companyId} ORDER BY x.cost_date DESC LIMIT 1000`;
  const total=rows.reduce((n:any,x:any)=>n+Number(x.amount||0),0);
  return NextResponse.json({costs:rows,totalAmount:total});
 }catch(e){console.error("Unified Autos vehicle costs GET",e);return NextResponse.json({error:"Could not load vehicle costs."},{status:500});}
}
export async function POST(req:NextRequest){
 try{
  const c=await context();if("response" in c)return c.response;
  if(c.role==="STAFF")return NextResponse.json({error:"Only an Autos administrator or Group Owner can record vehicle costs."},{status:403});
  const b=await req.json(),vehicleId=clean(b.vehicleId,128),description=clean(b.description,1000),supplier=clean(b.supplier,200),reference=clean(b.reference,120);
  const raw=String(b.amount??"").trim();
  if(!vehicleId||!description||!/^\d+(?:\.\d{1,2})?$/.test(raw)||Number(raw)<=0)return NextResponse.json({error:"Select a vehicle and enter a description and valid positive amount."},{status:400});
  const costType=kinds.includes(b.costType)?b.costType:"other";
  const date=b.costDate?new Date(String(b.costDate)):new Date();
  if(Number.isNaN(date.getTime()))return NextResponse.json({error:"Enter a valid cost date."},{status:400});
  const vehicle=await c.sql`SELECT id FROM public.autos_vehicles WHERE id=${vehicleId} AND company_id=${c.companyId} LIMIT 1`;
  if(!vehicle.length)return NextResponse.json({error:"Vehicle not found."},{status:404});
  const rows=await c.sql`INSERT INTO public.autos_vehicle_costs(company_id,vehicle_id,cost_type,supplier,description,amount_ngn,cost_date,reference)
    VALUES(${c.companyId},${vehicleId},${costType},${supplier||null},${description},${raw},${date},${reference||null}) RETURNING id`;
  return NextResponse.json({id:String(rows[0].id)},{status:201});
 }catch(e){console.error("Unified Autos vehicle cost create failed",e);return NextResponse.json({error:"Vehicle cost could not be saved."},{status:500});}
}
