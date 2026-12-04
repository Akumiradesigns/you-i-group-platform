import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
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
 return {sql,companyId:String(rows[0].id),businessId:access.business.id,email:access.access.email,role:access.business.role} as const;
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
  const costId=randomUUID(),financeId='fin_'+randomUUID(),auditId=randomUUID();
  const parts=raw.split('.'),amountKobo=(BigInt(parts[0])*100n+BigInt(((parts[1]||'')+'00').slice(0,2))).toString();
  const rows=await c.sql`
   WITH saved_cost AS (
    INSERT INTO public.autos_vehicle_costs(id,company_id,vehicle_id,cost_type,supplier,description,amount_ngn,cost_date,reference)
    VALUES(${costId},${c.companyId},${vehicleId},${costType},${supplier||null},${description},${raw},${date},${reference||null})
    RETURNING id,vehicle_id,amount_ngn,cost_type,description,supplier,cost_date,reference
   ),
   finance AS (
    INSERT INTO public."FinanceEntry"
     ("id","businessId","entryType","amountKobo","currency","description","supplierName","reference","status","occurredAt","relatedEntityType","relatedEntityId","notes","createdAt","updatedAt")
    SELECT ${financeId},${c.businessId},'DIRECT_COST',${amountKobo}::bigint,'NGN',
     'Autos vehicle cost: '||v.make||' '||v.model||' — '||x.description,
     x.supplier,COALESCE(x.reference,'AUTOS-COST-'||x.id),'RECORDED',x.cost_date,'AutosVehicleCost',x.id,
     jsonb_build_object('costType',x.cost_type,'vehicleId',x.vehicle_id)::text,NOW(),NOW()
    FROM saved_cost x JOIN public.autos_vehicles v ON v.id=x.vehicle_id AND v.company_id=${c.companyId}
    ON CONFLICT ("businessId","entryType","relatedEntityType","relatedEntityId")
     WHERE "relatedEntityType" IN ('AutosSale','AutosSalePayment','AutosVehicleCost') DO NOTHING
    RETURNING "id","businessId"
   ),
   audit AS (
    INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
    SELECT ${auditId},f."businessId",NULL,'AUTOS_COST_POSTED_TO_FINANCE','FinanceEntry',f."id",
     jsonb_build_object('createdBy',${c.email},'source','AutosVehicleCost','costId',${costId}),NOW()
    FROM finance f RETURNING "entityId"
   )
   SELECT x.id FROM saved_cost x
  `;
  return NextResponse.json({id:String(rows[0].id),financePosted:true},{status:201});
 }catch(e){console.error("Unified Autos vehicle cost create failed",e);return NextResponse.json({error:"Vehicle cost could not be saved."},{status:500});}
}
