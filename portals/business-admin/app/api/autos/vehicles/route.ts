import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { auth } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

async function context() {
  const { data } = await auth.getSession();
  const email = data?.user?.email?.toLowerCase() || "";
  const allowed = (process.env.PORTAL_ADMIN_EMAILS || "").split(",").map(x => x.trim().toLowerCase());
  const group = (process.env.PORTAL_GROUP_ADMIN_EMAILS || "").split(",").map(x => x.trim().toLowerCase());
  if (!email || (!allowed.includes(email) && !group.includes(email)) || process.env.PORTAL_BUSINESS_SLUG !== "autos") return null;
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is missing");
  const sql = neon(process.env.DATABASE_URL);
  const rows = await sql\`SELECT "id" FROM public."Business" WHERE "slug"='autos' AND "isActive"=true LIMIT 1\`;
  if (!rows.length) throw new Error("Autos business is not provisioned");
  return { sql, businessId: String(rows[0].id) };
}

export async function GET() {
  try {
    const ctx = await context();
    if (!ctx) return NextResponse.json({error:"Not authorised"},{status:403});
    const rows = await ctx.sql\`SELECT v."id",v."make",v."model",v."year",v."trim",v."vehicleType",v."mileageKm",v."condition",v."priceKobo",v."description",v."transmission",v."fuelType",v."exteriorColor",v."availability",v."isActive",COALESCE((SELECT json_agg(json_build_object('id',i."id",'url',i."url") ORDER BY i."sortOrder") FROM public."VehicleImage" i WHERE i."vehicleId"=v."id"),'[]'::json) AS images FROM public."Vehicle" v WHERE v."businessId"=\${ctx.businessId} ORDER BY v."createdAt" DESC\`;
    return NextResponse.json({vehicles:rows.map((v:any)=>({...v,priceNaira:Number(v.priceKobo)/100,images:Array.isArray(v.images)?v.images:[]}))});
  } catch (e) { console.error("Autos inventory GET failed",e); return NextResponse.json({error:"Inventory could not be loaded. Check database configuration."},{status:500}); }
}

export async function POST(req:NextRequest) {
  try {
    const ctx=await context(); if(!ctx) return NextResponse.json({error:"Not authorised"},{status:403});
    const b=await req.json();
    const make=String(b.make||"").trim(), model=String(b.model||"").trim(), description=String(b.description||"").trim();
    const year=Number(b.year), price=Number(b.priceNaira);
    if(!make||!model||!description||!Number.isInteger(year)||year<1900||year>2100||!Number.isFinite(price)||price<0) return NextResponse.json({error:"Enter valid vehicle details."},{status:400});
    const condition=["BRAND_NEW","FOREIGN_USED","NIGERIAN_USED"].includes(b.condition)?b.condition:"FOREIGN_USED";
    const availability=["AVAILABLE","RESERVED","SOLD"].includes(b.availability)?b.availability:"AVAILABLE";
    const inserted=await ctx.sql\`INSERT INTO public."Vehicle" ("id","businessId","make","model","year","trim","vehicleType","mileageKm","condition","priceKobo","description","transmission","fuelType","exteriorColor","availability","isActive","createdAt","updatedAt") VALUES (gen_random_uuid()::text,\${ctx.businessId},\${make},\${model},\${year},\${String(b.trim||"").trim()||null},\${String(b.vehicleType||"Car")},\${b.mileageKm?Number(b.mileageKm):null},\${condition}::"VehicleCondition",\${Math.round(price*100)},\${description},\${String(b.transmission||"").trim()||null},\${String(b.fuelType||"").trim()||null},\${String(b.exteriorColor||"").trim()||null},\${availability}::"VehicleAvailability",true,NOW(),NOW()) RETURNING "id"\`;
    const id=String(inserted[0].id);
    const images=Array.isArray(b.images)?b.images.map((x:unknown)=>String(x).trim()).filter((x:string)=>/^https:\\/\\//i.test(x)).slice(0,12):[];
    for(let i=0;i<images.length;i++) await ctx.sql\`INSERT INTO public."VehicleImage" ("id","vehicleId","url","sortOrder") VALUES (gen_random_uuid()::text,\${id},\${images[i]},\${i})\`;
    return NextResponse.json({id},{status:201});
  } catch(e) { console.error("Autos inventory POST failed",e); return NextResponse.json({error:"Vehicle could not be saved."},{status:500}); }
}

export async function PATCH(req:NextRequest) {
  try {
    const ctx=await context(); if(!ctx) return NextResponse.json({error:"Not authorised"},{status:403});
    const b=await req.json(), id=String(b.id||"");
    if(!id) return NextResponse.json({error:"Vehicle ID is required."},{status:400});
    const make=String(b.make||"").trim(),model=String(b.model||"").trim(),description=String(b.description||"").trim(),year=Number(b.year),price=Number(b.priceNaira);
    if(!make||!model||!description||!Number.isInteger(year)||!Number.isFinite(price)||price<0) return NextResponse.json({error:"Enter valid vehicle details."},{status:400});
    const condition=["BRAND_NEW","FOREIGN_USED","NIGERIAN_USED"].includes(b.condition)?b.condition:"FOREIGN_USED";
    const availability=["AVAILABLE","RESERVED","SOLD"].includes(b.availability)?b.availability:"AVAILABLE";
    const rows=await ctx.sql\`UPDATE public."Vehicle" SET "make"=\${make},"model"=\${model},"year"=\${year},"trim"=\${String(b.trim||"").trim()||null},"vehicleType"=\${String(b.vehicleType||"Car")},"mileageKm"=\${b.mileageKm?Number(b.mileageKm):null},"condition"=\${condition}::"VehicleCondition","priceKobo"=\${Math.round(price*100)},"description"=\${description},"transmission"=\${String(b.transmission||"").trim()||null},"fuelType"=\${String(b.fuelType||"").trim()||null},"exteriorColor"=\${String(b.exteriorColor||"").trim()||null},"availability"=\${availability}::"VehicleAvailability","updatedAt"=NOW() WHERE "id"=\${id} AND "businessId"=\${ctx.businessId} RETURNING "id"\`;
    if(!rows.length) return NextResponse.json({error:"Vehicle not found."},{status:404});
    const images=Array.isArray(b.images)?b.images.map((x:unknown)=>String(x).trim()).filter((x:string)=>/^https:\\/\\//i.test(x)).slice(0,12):[];
    await ctx.sql\`DELETE FROM public."VehicleImage" WHERE "vehicleId"=\${id}\`;
    for(let i=0;i<images.length;i++) await ctx.sql\`INSERT INTO public."VehicleImage" ("id","vehicleId","url","sortOrder") VALUES (gen_random_uuid()::text,\${id},\${images[i]},\${i})\`;
    return NextResponse.json({success:true});
  } catch(e) { console.error("Autos inventory PATCH failed",e); return NextResponse.json({error:"Vehicle could not be updated."},{status:500}); }
}

export async function DELETE(req:NextRequest) {
  try {
    const ctx=await context(); if(!ctx) return NextResponse.json({error:"Not authorised"},{status:403});
    const id=req.nextUrl.searchParams.get("id")||"";
    const rows=await ctx.sql\`UPDATE public."Vehicle" SET "isActive"=false,"updatedAt"=NOW() WHERE "id"=\${id} AND "businessId"=\${ctx.businessId} RETURNING "id"\`;
    if(!rows.length) return NextResponse.json({error:"Vehicle not found."},{status:404});
    return NextResponse.json({success:true});
  } catch(e) { console.error("Autos inventory DELETE failed",e); return NextResponse.json({error:"Vehicle could not be archived."},{status:500}); }
}
