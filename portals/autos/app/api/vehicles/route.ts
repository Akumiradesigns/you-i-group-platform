import {NextRequest,NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {auth} from "@/lib/auth/server";

export const dynamic="force-dynamic";

async function ctx(){
  const {data}=await auth.getSession();
  const email=data?.user?.email?.toLowerCase()||"";
  const admins=(process.env.AUTOS_ADMIN_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
  if(!email||!admins.includes(email))return null;
  if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL missing");
  const sql=neon(process.env.DATABASE_URL);
  const rows=await sql`SELECT id FROM public."Business" WHERE slug='autos' AND "isActive"=true LIMIT 1`;
  if(!rows.length)throw new Error("Autos business is not provisioned");
  return {sql,businessId:String(rows[0].id)};
}

const fail=(message:string,status=400)=>NextResponse.json({error:message},{status});
const clean=(v:unknown)=>typeof v==="string"?v.trim():"";
const toKobo=(v:unknown)=>{const n=Number(v);if(!Number.isFinite(n)||n<0||n>99999999999999)throw new Error("Enter a valid amount.");return BigInt(Math.round(n*100));};

function cleanMedia(value:unknown){
  if(!Array.isArray(value))return [];
  return value.map((item:any)=>{
    const url=String(typeof item==="string"?item:item?.url||"").trim();
    const mediaType=String(typeof item==="string"?"":item?.mediaType||"").toLowerCase();
    const inferred=/\.(mp4|webm|mov|m4v|3gp|mkv)(?:[?#]|$)/i.test(url)?"video":"image";
    return {url,mediaType:mediaType==="video"||mediaType==="image"?mediaType:inferred};
  }).filter(x=>/^https:\/\//i.test(x.url)).slice(0,15);
}

export async function GET(){
  try{
    const c=await ctx();if(!c)return fail("Not authorised",403);
    const rows=await c.sql`
      SELECT v.id,v.make,v.model,v."year" AS model_year,v.trim,v."vehicleType" AS vehicle_type,
        v."mileageKm" AS mileage_km,
        CASE v.condition::text WHEN 'BRAND_NEW' THEN 'brand_new' WHEN 'NIGERIAN_USED' THEN 'nigerian_used' ELSE 'foreign_used' END AS condition,
        (v."priceKobo"::numeric/100)::text AS price_ngn,
        (v."purchaseCostKobo"::numeric/100)::text AS purchase_cost_ngn,
        CASE WHEN v."soldPriceKobo" IS NULL THEN NULL ELSE (v."soldPriceKobo"::numeric/100)::text END AS sold_price_ngn,
        v."saleDate" AS sale_date,v.description,v.transmission,v."fuelType" AS fuel_type,
        v."exteriorColor" AS exterior_color,
        LOWER(v.availability::text) AS availability,v."isActive" AS is_active,
        v."isPublished" AS is_published,v."isFeatured" AS is_featured,v."createdAt" AS created_at,
        COALESCE((SELECT json_agg(json_build_object('id',i.id,'url',i.url,'mediaType',i."mediaType") ORDER BY i."sortOrder") FROM public."VehicleImage" i WHERE i."vehicleId"=v.id),'[]'::json) AS images
      FROM public."Vehicle" v WHERE v."businessId"=${c.businessId}
      ORDER BY v."createdAt" DESC
    `;
    return NextResponse.json({vehicles:rows.map((v:any)=>({...v,price_ngn:Number(v.price_ngn),purchase_cost_ngn:Number(v.purchase_cost_ngn),sold_price_ngn:v.sold_price_ngn===null?null:Number(v.sold_price_ngn),mileage_km:v.mileage_km===null?null:Number(v.mileage_km),images:Array.isArray(v.images)?v.images:[]}))});
  }catch(e){console.error("Autos vehicles GET",e);return fail("Could not load vehicle inventory.",500);}
}

export async function POST(req:NextRequest){
  try{
    const c=await ctx();if(!c)return fail("Not authorised",403);
    const b=await req.json();
    const make=clean(b.make),model=clean(b.model),description=clean(b.description),year=Number(b.model_year),price=toKobo(b.price_ngn),purchaseCost=toKobo(b.purchase_cost_ngn||0);
    if(!make||!model||!description||!Number.isInteger(year)||year<1900||year>2100)return fail("Enter valid vehicle details.");
    const soldPrice=b.sold_price_ngn===null||b.sold_price_ngn===""?null:toKobo(b.sold_price_ngn);
    const condition=b.condition==="brand_new"?"BRAND_NEW":b.condition==="nigerian_used"?"NIGERIAN_USED":"FOREIGN_USED";
    const availability=["available","reserved","sold"].includes(b.availability)?String(b.availability).toUpperCase():"AVAILABLE";
    const id="autos_"+crypto.randomUUID().replace(/-/g,"");
    const rows=await c.sql`
      INSERT INTO public."Vehicle" (id,"businessId",make,model,"year",trim,"vehicleType","mileageKm",condition,"priceKobo","purchaseCostKobo","soldPriceKobo","saleDate",description,transmission,"fuelType","exteriorColor",availability,"isPublished","isFeatured","updatedAt")
      VALUES (${id},${c.businessId},${make},${model},${year},${clean(b.trim)||null},${clean(b.vehicle_type)||"Car"},${b.mileage_km?Number(b.mileage_km):null},${condition}::"VehicleCondition",${price},${purchaseCost},${soldPrice},${availability==="SOLD"?new Date():null},${description},${clean(b.transmission)||null},${clean(b.fuel_type)||null},${clean(b.exterior_color)||null},${availability}::"VehicleAvailability",${b.is_published!==false},${b.is_featured===true},now())
      RETURNING id
    `;
    const vehicleId=String(rows[0].id),media=cleanMedia(b.images);
    for(let i=0;i<media.length;i++)await c.sql`INSERT INTO public."VehicleImage"(id,"vehicleId",url,"mediaType","sortOrder") VALUES (${vehicleId+"_img_"+i},${vehicleId},${media[i].url},${media[i].mediaType},${i})`;
    return NextResponse.json({id:vehicleId},{status:201});
  }catch(e){console.error("Autos vehicles POST",e);return fail(e instanceof Error?e.message:"Vehicle could not be saved.",500);}
}

export async function PATCH(req:NextRequest){
  try{
    const c=await ctx();if(!c)return fail("Not authorised",403);
    const b=await req.json(),id=clean(b.id);
    if(!id)return fail("Vehicle ID is required.");
    const make=clean(b.make),model=clean(b.model),description=clean(b.description),year=Number(b.model_year);
    if(!make||!model||!description||!Number.isInteger(year)||year<1900||year>2100)return fail("Enter valid vehicle details.");
    const price=toKobo(b.price_ngn),purchaseCost=toKobo(b.purchase_cost_ngn||0);
    const soldPrice=b.sold_price_ngn===null||b.sold_price_ngn===""?null:toKobo(b.sold_price_ngn);
    const condition=b.condition==="brand_new"?"BRAND_NEW":b.condition==="nigerian_used"?"NIGERIAN_USED":"FOREIGN_USED";
    const availability=["available","reserved","sold"].includes(b.availability)?String(b.availability).toUpperCase():"AVAILABLE";
    const rows=await c.sql`
      UPDATE public."Vehicle" SET make=${make},model=${model},"year"=${year},trim=${clean(b.trim)||null},"vehicleType"=${clean(b.vehicle_type)||"Car"},
        "mileageKm"=${b.mileage_km?Number(b.mileage_km):null},condition=${condition}::"VehicleCondition","priceKobo"=${price},
        "purchaseCostKobo"=${purchaseCost},"soldPriceKobo"=${soldPrice},"saleDate"=CASE WHEN ${availability}='SOLD' THEN COALESCE("saleDate",now()) ELSE NULL END,
        description=${description},transmission=${clean(b.transmission)||null},"fuelType"=${clean(b.fuel_type)||null},"exteriorColor"=${clean(b.exterior_color)||null},
        availability=${availability}::"VehicleAvailability","isPublished"=${b.is_published!==false},"isFeatured"=${b.is_featured===true},"updatedAt"=now()
      WHERE id=${id} AND "businessId"=${c.businessId} RETURNING id
    `;
    if(!rows.length)return fail("Vehicle not found.",404);
    await c.sql`DELETE FROM public."VehicleImage" WHERE "vehicleId"=${id}`;
    const media=cleanMedia(b.images);
    for(let i=0;i<media.length;i++)await c.sql`INSERT INTO public."VehicleImage"(id,"vehicleId",url,"mediaType","sortOrder") VALUES (${id+"_img_"+i},${id},${media[i].url},${media[i].mediaType},${i})`;
    return NextResponse.json({success:true});
  }catch(e){console.error("Autos vehicles PATCH",e);return fail(e instanceof Error?e.message:"Vehicle could not be updated.",500);}
}

export async function DELETE(req:NextRequest){
  try{
    const c=await ctx();if(!c)return fail("Not authorised",403);
    const id=req.nextUrl.searchParams.get("id")||"";
    const rows=await c.sql`UPDATE public."Vehicle" SET "isActive"=false,"isPublished"=false,"updatedAt"=now() WHERE id=${id} AND "businessId"=${c.businessId} RETURNING id`;
    if(!rows.length)return fail("Vehicle not found.",404);
    return NextResponse.json({success:true});
  }catch(e){console.error("Autos vehicles DELETE",e);return fail("Could not archive vehicle.",500);}
}
