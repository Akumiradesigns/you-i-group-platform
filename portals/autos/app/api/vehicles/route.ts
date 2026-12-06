import {NextRequest,NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {auth} from "@/lib/auth/server";
import {randomUUID} from "node:crypto";
export const dynamic="force-dynamic";
async function ctx(){
 const {data}=await auth.getSession(),email=data?.user?.email?.toLowerCase()||"",admins=(process.env.AUTOS_ADMIN_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
 if(!email||!admins.includes(email))return null;
 if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL missing");
 return {sql:neon(process.env.DATABASE_URL)};
}
const fail=(message:string,status=400)=>NextResponse.json({error:message},{status});
const conditions=["BRAND_NEW","PRE_ORDER","FAIRLY_USED","NIGERIAN_USED"] as const;
function condition(value:unknown){const v=String(value||"").toLowerCase().replace(/[^a-z]/g,"");if(v==="brandnew"||v==="new")return "BRAND_NEW";if(v==="preorder"||v==="preordered")return "PRE_ORDER";if(v==="fairlyused"||v==="foreignused")return "FAIRLY_USED";if(v==="nigerianused")return "NIGERIAN_USED";return null;}
function cleanMedia(value:unknown){if(!Array.isArray(value))return [];return value.map((item:any)=>{const url=String(typeof item==="string"?item:item?.url||"").trim(),kind=String(typeof item==="string"?"":item?.mediaType||"").toLowerCase(),inferred=/\.(mp4|webm|mov|m4v|3gp|mkv)(?:[?#]|$)/i.test(url)?"video":"image";return {url,mediaType:kind==="video"||kind==="image"?kind:inferred};}).filter(x=>/^https:\/\//i.test(x.url)).slice(0,15);}
async function companyId(sql:any){const rows=await sql`SELECT id FROM "Business" WHERE slug='autos' AND "isActive"=true LIMIT 1`;if(!rows.length)throw new Error("Autos business is not provisioned in the shared catalogue database");return String(rows[0].id);}
export async function GET(){try{const c=await ctx();if(!c)return fail("Not authorised",403);const businessId=await companyId(c.sql);
 const rows=await c.sql`SELECT v.id,v.make,v.model,v.year,v.trim,v."vehicleType",v."mileageKm",v.condition,v."priceKobo",v.description,v.transmission,v."fuelType",v."exteriorColor",v.availability,v."isActive",v."createdAt",COALESCE((SELECT json_agg(json_build_object('id',i.id,'url',i.url,'altText',i."altText",'mediaType',i."mediaType") ORDER BY i."sortOrder") FROM "VehicleImage" i WHERE i."vehicleId"=v.id),'[]'::json) images FROM "Vehicle" v WHERE v."businessId"=${businessId} ORDER BY v."createdAt" DESC`;
 return NextResponse.json({vehicles:rows.map((v:any)=>({id:v.id,make:v.make,model:v.model,model_year:Number(v.year),trim:v.trim,vehicle_type:v.vehicleType,mileage_km:v.mileageKm===null?null:Number(v.mileageKm),condition:String(v.condition).toLowerCase(),price_ngn:Number(v.priceKobo)/100,purchase_cost_ngn:0,sold_price_ngn:null,sale_date:null,description:v.description,transmission:v.transmission,fuel_type:v.fuelType,exterior_color:v.exteriorColor,availability:String(v.availability).toLowerCase(),is_active:v.isActive,images:Array.isArray(v.images)?v.images:[]}))},{headers:{"Cache-Control":"no-store"}});
 }catch(e){console.error("Autos shared vehicle GET",e);return fail("Could not load shared vehicle inventory.",500);}}
export async function POST(req:NextRequest){try{const c=await ctx();if(!c)return fail("Not authorised",403);const b=await req.json(),businessId=await companyId(c.sql),id=randomUUID();
 const make=String(b.make||"").trim(),model=String(b.model||"").trim(),description=String(b.description||"").trim(),year=Number(b.model_year),price=Number(b.price_ngn),cond=condition(b.condition);
 if(!make||!model||!description||!Number.isInteger(year)||year<1900||year>2100||!Number.isFinite(price)||price<0||!cond)return fail("Enter valid vehicle details and select one of the four vehicle conditions.");
 const availability=["available","reserved","sold"].includes(b.availability)?String(b.availability).toUpperCase():"AVAILABLE",media=cleanMedia(b.images);
 await c.sql`INSERT INTO "Vehicle"(id,"businessId",make,model,year,trim,"vehicleType","mileageKm",condition,"priceKobo",description,transmission,"fuelType","exteriorColor",availability,"isActive","createdAt","updatedAt") VALUES(${id},${businessId},${make},${model},${year},${String(b.trim||"").trim()||null},${String(b.vehicle_type||"Car")},${b.mileage_km?Number(b.mileage_km):null},${cond},${Math.round(price*100)},${description},${String(b.transmission||"").trim()||null},${String(b.fuel_type||"").trim()||null},${String(b.exterior_color||"").trim()||null},${availability},true,now(),now())`;
 for(let i=0;i<media.length;i++)await c.sql`INSERT INTO "VehicleImage"(id,"vehicleId",url,"altText","sortOrder","mediaType") VALUES(${randomUUID()},${id},${media[i].url},${make+" "+model+" vehicle media"},${i},${media[i].mediaType})`;
 return NextResponse.json({id},{status:201});
 }catch(e){console.error("Autos shared vehicle POST",e);return fail("Vehicle could not be saved to the shared catalogue.",500);}}
export async function PATCH(req:NextRequest){try{const c=await ctx();if(!c)return fail("Not authorised",403);const b=await req.json(),id=String(b.id||""),businessId=await companyId(c.sql);
 const make=String(b.make||"").trim(),model=String(b.model||"").trim(),description=String(b.description||"").trim(),year=Number(b.model_year),price=Number(b.price_ngn),cond=condition(b.condition);
 if(!id||!make||!model||!description||!Number.isInteger(year)||year<1900||year>2100||!Number.isFinite(price)||price<0||!cond)return fail("Enter valid vehicle details and select one of the four vehicle conditions.");
 const availability=["available","reserved","sold"].includes(b.availability)?String(b.availability).toUpperCase():"AVAILABLE";
 const rows=await c.sql`UPDATE "Vehicle" SET make=${make},model=${model},year=${year},trim=${String(b.trim||"").trim()||null},"vehicleType"=${String(b.vehicle_type||"Car")},"mileageKm"=${b.mileage_km?Number(b.mileage_km):null},condition=${cond},"priceKobo"=${Math.round(price*100)},description=${description},transmission=${String(b.transmission||"").trim()||null},"fuelType"=${String(b.fuel_type||"").trim()||null},"exteriorColor"=${String(b.exterior_color||"").trim()||null},availability=${availability},"updatedAt"=now() WHERE id=${id} AND "businessId"=${businessId} RETURNING id`;
 if(!rows.length)return fail("Vehicle not found.",404);
 await c.sql`DELETE FROM "VehicleImage" WHERE "vehicleId"=${id}`;const media=cleanMedia(b.images);
 for(let i=0;i<media.length;i++)await c.sql`INSERT INTO "VehicleImage"(id,"vehicleId",url,"altText","sortOrder","mediaType") VALUES(${randomUUID()},${id},${media[i].url},${make+" "+model+" vehicle media"},${i},${media[i].mediaType})`;
 return NextResponse.json({success:true});
 }catch(e){console.error("Autos shared vehicle PATCH",e);return fail("Vehicle could not be updated.",500);}}
export async function DELETE(req:NextRequest){try{const c=await ctx();if(!c)return fail("Not authorised",403);const id=req.nextUrl.searchParams.get("id")||"",businessId=await companyId(c.sql);const rows=await c.sql`UPDATE "Vehicle" SET "isActive"=false,"updatedAt"=now() WHERE id=${id} AND "businessId"=${businessId} RETURNING id`;if(!rows.length)return fail("Vehicle not found.",404);return NextResponse.json({success:true});}catch(e){console.error("Autos shared vehicle DELETE",e);return fail("Vehicle could not be archived.",500);}}
