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
 const sql=neon(process.env.DATABASE_URL);
 await sql`ALTER TABLE public."Vehicle" ADD COLUMN IF NOT EXISTS "isSpecialOffer" BOOLEAN NOT NULL DEFAULT false`;
 return {sql,businessId:access.business.id,role:access.business.role} as const;
}
const fail=(error:string,status=400)=>NextResponse.json({error},{status});
const str=(v:unknown,max=5000)=>typeof v==="string"?v.trim().slice(0,max):"";
function kobo(v:unknown,zero=true):string|null{
 const raw=String(v??"").trim();if(!/^\d+(?:\.\d{1,2})?$/.test(raw))return null;
 const [whole,frac=""]=raw.split(".");const n=BigInt(whole)*100n+BigInt((frac+"00").slice(0,2));
 return zero?n>=0n?n.toString():null:n>0n?n.toString():null;
}
type VehicleInput = { make:string; model:string; description:string; year:number; price:string; purchase:string; mileage:number|null; trim:string|null; vehicleType:string; condition:string; availability:string; transmission:string|null; fuelType:string|null; exteriorColor:string|null; isSpecialOffer:boolean };
type VehicleValidation = { ok:false; error:string } | { ok:true; value:VehicleInput };
function validate(b:any):VehicleValidation{
 const make=str(b.make,100),model=str(b.model,100),description=str(b.description,5000),year=Number(b.model_year);
 const price=kobo(b.price_ngn),purchase=kobo(b.purchase_cost_ngn??"0");
 const mileage=b.mileage_km==null||b.mileage_km===""?null:Number(b.mileage_km);
 const conditions:any={brand_new:"BRAND_NEW",foreign_used:"FOREIGN_USED",nigerian_used:"NIGERIAN_USED"};
 if(!make||!model||!description||!Number.isInteger(year)||year<1900||year>2100)return {ok:false,error:"Enter the make, model, description and a valid model year."};
 if(price===null||purchase===null||(mileage!==null&&(!Number.isInteger(mileage)||mileage<0)))return {ok:false,error:"Enter valid prices and mileage."};
 return {ok:true,value:{make,model,description,year,price,purchase,mileage,trim:str(b.trim,100)||null,vehicleType:str(b.vehicle_type,60)||"Car",condition:conditions[b.condition]||"FOREIGN_USED",availability:"AVAILABLE",transmission:str(b.transmission,60)||null,fuelType:str(b.fuel_type,60)||null,exteriorColor:str(b.exterior_color,60)||null,isSpecialOffer:b.is_special_offer===true}};
}
export async function GET(){
 try{const c=await context();if("response" in c)return c.response;
 const rows=await c.sql`SELECT v."id",v."make",v."model",v."year" AS model_year,v."trim",v."vehicleType" AS vehicle_type,v."mileageKm" AS mileage_km,LOWER(v."condition"::text) AS condition,(v."priceKobo"::numeric/100)::text AS price_ngn,CASE WHEN ${c.role} <> 'STAFF' THEN (v."purchaseCostKobo"::numeric/100)::text ELSE NULL END AS purchase_cost_ngn,CASE WHEN ${c.role} <> 'STAFF' THEN (v."soldPriceKobo"::numeric/100)::text ELSE NULL END AS sold_price_ngn,v."saleDate" AS sale_date,v."description",v."transmission",v."fuelType" AS fuel_type,v."exteriorColor" AS exterior_color,LOWER(v."availability"::text) AS availability,v."isActive" AS is_active,v."isSpecialOffer" AS is_special_offer,v."createdAt" AS created_at,COALESCE((SELECT json_agg(json_build_object('id',i."id",'url',i."url",'mediaType','image') ORDER BY i."sortOrder") FROM public."VehicleImage" i WHERE i."vehicleId"=v."id"),'[]'::json) AS images FROM public."Vehicle" v WHERE v."businessId"=${c.businessId} ORDER BY v."createdAt" DESC LIMIT 500`;
 return NextResponse.json({vehicles:rows});
 }catch(e){console.error("Autos inventory GET",e);return fail("Could not load vehicle inventory.",500);}
}
export async function POST(req:NextRequest){
 try{const c=await context();if("response" in c)return c.response;if(c.role==="STAFF")return fail("Only an Autos administrator or Group Owner can add vehicles.",403);
 const checked=validate(await req.json());if(!checked.ok)return fail(checked.error);const v:VehicleInput=checked.value,id=randomUUID();
 const financeId="fin_autos_purchase_"+id;
 const rows=await c.sql`WITH vehicle AS (INSERT INTO public."Vehicle" ("id","businessId","make","model","year","trim","vehicleType","mileageKm","condition","priceKobo","purchaseCostKobo","soldPriceKobo","saleDate","description","transmission","fuelType","exteriorColor","availability","isActive","isSpecialOffer","createdAt","updatedAt") VALUES (${id},${c.businessId},${v.make},${v.model},${v.year},${v.trim},${v.vehicleType},${v.mileage},${v.condition},${v.price},${v.purchase},NULL,NULL,${v.description},${v.transmission},${v.fuelType},${v.exteriorColor},${v.availability}::public."VehicleAvailability",true,${v.isSpecialOffer},now(),now()) RETURNING "id","make","model","purchaseCostKobo"),finance AS (INSERT INTO public."FinanceEntry" ("id","businessId","entryType","amountKobo","currency","description","status","occurredAt","relatedEntityType","relatedEntityId","notes","createdAt","updatedAt") SELECT ${financeId},${c.businessId},'DIRECT_COST',v."purchaseCostKobo",'NGN','Vehicle acquisition: '||v."make"||' '||v."model",'RECORDED',now(),'AutosVehiclePurchase',v."id",'Initial vehicle acquisition cost',now(),now() FROM vehicle v WHERE v."purchaseCostKobo">0 ON CONFLICT DO NOTHING RETURNING "id") SELECT v."id" FROM vehicle v`;
 if(!rows.length)return fail("Vehicle could not be saved.",500);
 return NextResponse.json({id},{status:201});
 }catch(e){console.error("Autos inventory POST",e);return fail("Vehicle could not be saved.",500);}
}
export async function PATCH(req:NextRequest){
 try{const c=await context();if("response" in c)return c.response;if(c.role==="STAFF")return fail("Only an Autos administrator or Group Owner can edit vehicles.",403);
 const b=await req.json(),id=str(b.id,128);if(!id)return fail("Vehicle ID is required.");const checked=validate(b);if(!checked.ok)return fail(checked.error);const v:VehicleInput=checked.value;
 const financeId="fin_autos_purchase_"+id;
 const rows=await c.sql`WITH existing AS MATERIALIZED (SELECT "id" FROM public."FinanceEntry" WHERE "businessId"=${c.businessId} AND "entryType"='DIRECT_COST' AND "relatedEntityType"='AutosVehiclePurchase' AND "relatedEntityId"=${id}),vehicle AS (UPDATE public."Vehicle" SET "make"=${v.make},"model"=${v.model},"year"=${v.year},"trim"=${v.trim},"vehicleType"=${v.vehicleType},"mileageKm"=${v.mileage},"condition"=${v.condition}::public."VehicleCondition","priceKobo"=${v.price},"purchaseCostKobo"=${v.purchase},"description"=${v.description},"transmission"=${v.transmission},"fuelType"=${v.fuelType},"exteriorColor"=${v.exteriorColor},"isSpecialOffer"=${v.isSpecialOffer},"updatedAt"=now() WHERE "id"=${id} AND "businessId"=${c.businessId} AND (${v.purchase}::bigint>0 OR NOT EXISTS (SELECT 1 FROM existing)) RETURNING "id","make","model","purchaseCostKobo"),updated_finance AS (UPDATE public."FinanceEntry" f SET "amountKobo"=v."purchaseCostKobo","description"='Vehicle acquisition: '||v."make"||' '||v."model","updatedAt"=now() FROM vehicle v,existing e WHERE f."id"=e."id" AND v."purchaseCostKobo">0 RETURNING f."id"),inserted_finance AS (INSERT INTO public."FinanceEntry" ("id","businessId","entryType","amountKobo","currency","description","status","occurredAt","relatedEntityType","relatedEntityId","notes","createdAt","updatedAt") SELECT ${financeId},${c.businessId},'DIRECT_COST',v."purchaseCostKobo",'NGN','Vehicle acquisition: '||v."make"||' '||v."model",'RECORDED',now(),'AutosVehiclePurchase',v."id",'Initial vehicle acquisition cost',now(),now() FROM vehicle v WHERE v."purchaseCostKobo">0 AND NOT EXISTS (SELECT 1 FROM existing) ON CONFLICT DO NOTHING RETURNING "id") SELECT v."id" FROM vehicle v`;
 if(!rows.length)return fail("Vehicle not found, or an existing acquisition cost cannot be cleared. Use a correcting finance entry instead.",409);return NextResponse.json({success:true});
 }catch(e){console.error("Autos inventory PATCH",e);return fail("Vehicle could not be updated.",500);}
}
export async function DELETE(req:NextRequest){
 try{const c=await context();if("response" in c)return c.response;if(c.role==="STAFF")return fail("Only an Autos administrator or Group Owner can archive vehicles.",403);
 const id=str(req.nextUrl.searchParams.get("id"),128);if(!id)return fail("Vehicle ID is required.");
 const rows=await c.sql`UPDATE public."Vehicle" SET "isActive"=false,"updatedAt"=now() WHERE "id"=${id} AND "businessId"=${c.businessId} RETURNING "id"`;
 if(!rows.length)return fail("Vehicle not found.",404);return NextResponse.json({success:true});
 }catch(e){console.error("Autos inventory DELETE",e);return fail("Vehicle could not be archived.",500);}
}