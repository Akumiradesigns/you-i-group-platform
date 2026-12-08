import {NextRequest,NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {auth} from "@/lib/auth/server";
export const dynamic="force-dynamic";
async function ctx(){
 const {data}=await auth.getSession(),email=data?.user?.email?.toLowerCase()||"",admins=(process.env.AUTOS_ADMIN_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
 if(!email||!admins.includes(email))return null;
 if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL missing");
 const sql=neon(process.env.DATABASE_URL),rows=await sql`SELECT id FROM public.companies WHERE slug='you-and-i-autos' AND is_active=true LIMIT 1`;
 await sql`ALTER TABLE public.autos_vehicles ADD COLUMN IF NOT EXISTS is_special_offer boolean NOT NULL DEFAULT false`;\n await sql`ALTER TABLE public.autos_vehicles ADD COLUMN IF NOT EXISTS body_type text`;
 if(!rows.length)throw new Error("Autos company is not provisioned");
 return {sql,companyId:String(rows[0].id)};
}
const fail=(message:string,status=400)=>NextResponse.json({error:message},{status});
function cleanMedia(value:unknown){
 if(!Array.isArray(value))return [];
 return value.map((item:any)=>{const url=String(typeof item==="string"?item:item?.url||"").trim(),mediaType=String(typeof item==="string"?"":item?.mediaType||"").toLowerCase();const inferred=/\.(mp4|webm|mov|m4v|3gp|mkv)(?:[?#]|$)/i.test(url)?"video":"image";return {url,mediaType:mediaType==="video"||mediaType==="image"?mediaType:inferred};}).filter(x=>/^https:\/\//i.test(x.url)).slice(0,15);
}
export async function GET(){
 try{const c=await ctx();if(!c)return fail("Not authorised",403);
 const rows=await c.sql`SELECT v.id,v.make,v.model,v.model_year,v.trim,v.vehicle_type,v.mileage_km,v.condition,v.price_ngn,v.purchase_cost_ngn,v.sold_price_ngn,v.sale_date,v.description,v.transmission,v.fuel_type,v.exterior_color,v.availability,v.is_active,v.is_special_offer,v.created_at,COALESCE((SELECT json_agg(json_build_object('id',i.id,'url',i.url,'mediaType',i.media_type) ORDER BY i.sort_order) FROM public.autos_vehicle_images i WHERE i.vehicle_id=v.id),'[]'::json) images FROM public.autos_vehicles v WHERE v.company_id=${c.companyId} ORDER BY v.created_at DESC`;
 return NextResponse.json({vehicles:rows.map((v:any)=>({...v,price_ngn:Number(v.price_ngn),mileage_km:v.mileage_km===null?null:Number(v.mileage_km),images:Array.isArray(v.images)?v.images:[]}))});
 }catch(e){console.error("Autos vehicles GET",e);return fail("Could not load vehicle inventory.",500);}
}
export async function POST(req:NextRequest){
 try{const c=await ctx();if(!c)return fail("Not authorised",403);const b=await req.json();
 const make=String(b.make||"").trim(),model=String(b.model||"").trim(),description=String(b.description||"").trim(),year=Number(b.model_year),price=Number(b.price_ngn);
 if(!make||!model||!description||!Number.isInteger(year)||year<1900||year>2100||!Number.isFinite(price)||price<0)return fail("Enter valid vehicle details.");
 const condition=["brand_new","pre_order","foreign_used","nigerian_used"].includes(b.condition)?b.condition:"foreign_used",availability=["available","reserved","sold"].includes(b.availability)?b.availability:"available",purchaseCost=Number(b.purchase_cost_ngn||0),soldPrice=b.sold_price_ngn===null||b.sold_price_ngn===""?null:Number(b.sold_price_ngn);
 if(!Number.isFinite(purchaseCost)||purchaseCost<0|| (soldPrice!==null&&(!Number.isFinite(soldPrice)||soldPrice<0)))return fail("Enter valid purchase and sale costs.");
 const rows=await c.sql`INSERT INTO public.autos_vehicles(company_id,make,model,model_year,trim,vehicle_type,mileage_km,condition,body_type,price_ngn,purchase_cost_ngn,sold_price_ngn,sale_date,description,transmission,fuel_type,exterior_color,availability,is_special_offer) VALUES(${c.companyId},${make},${model},${year},${String(b.trim||"").trim()||null},${String(b.vehicle_type||"Car")},${b.mileage_km?Number(b.mileage_km):null},${condition},${String(b.body_type||"").trim()||null},${price},${purchaseCost},${soldPrice},${availability==="sold"?new Date():null},${description},${String(b.transmission||"").trim()||null},${String(b.fuel_type||"").trim()||null},${String(b.exterior_color||"").trim()||null},${availability},${b.is_special_offer===true}) RETURNING id`;
 const id=String(rows[0].id),media=cleanMedia(b.images);for(let i=0;i<media.length;i++)await c.sql`INSERT INTO public.autos_vehicle_images(vehicle_id,url,media_type,sort_order) VALUES(${id},${media[i].url},${media[i].mediaType},${i})`;
 return NextResponse.json({id},{status:201});
 }catch(e){console.error("Autos vehicles POST",e);return fail("Vehicle could not be saved.",500);}
}
export async function PATCH(req:NextRequest){
 try{const c=await ctx();if(!c)return fail("Not authorised",403);const b=await req.json(),id=String(b.id||"");
 if(!id)return fail("Vehicle ID is required.");
 const make=String(b.make||"").trim(),model=String(b.model||"").trim(),description=String(b.description||"").trim(),year=Number(b.model_year),price=Number(b.price_ngn);
 if(!make||!model||!description||!Number.isInteger(year)||year<1900||year>2100||!Number.isFinite(price)||price<0)return fail("Enter valid vehicle details.");
 const condition=["brand_new","pre_order","foreign_used","nigerian_used"].includes(b.condition)?b.condition:"foreign_used",availability=["available","reserved","sold"].includes(b.availability)?b.availability:"available",purchaseCost=Number(b.purchase_cost_ngn||0),soldPrice=b.sold_price_ngn===null||b.sold_price_ngn===""?null:Number(b.sold_price_ngn);
 if(!Number.isFinite(purchaseCost)||purchaseCost<0||(soldPrice!==null&&(!Number.isFinite(soldPrice)||soldPrice<0)))return fail("Enter valid purchase and sale costs.");
 const rows=await c.sql`UPDATE public.autos_vehicles SET make=${make},model=${model},model_year=${year},trim=${String(b.trim||"").trim()||null},vehicle_type=${String(b.vehicle_type||"Car")},mileage_km=${b.mileage_km?Number(b.mileage_km):null},condition=${condition},body_type=${String(b.body_type||"").trim()||null},price_ngn=${price},purchase_cost_ngn=${purchaseCost},sold_price_ngn=${soldPrice},sale_date=CASE WHEN ${availability}='sold' THEN COALESCE(sale_date,now()) ELSE NULL END,description=${description},transmission=${String(b.transmission||"").trim()||null},fuel_type=${String(b.fuel_type||"").trim()||null},exterior_color=${String(b.exterior_color||"").trim()||null},availability=${availability},is_special_offer=${b.is_special_offer===true},updated_at=now() WHERE id=${id} AND company_id=${c.companyId} RETURNING id`;
 if(!rows.length)return fail("Vehicle not found.",404);
 await c.sql`DELETE FROM public.autos_vehicle_images WHERE vehicle_id=${id}`;const media=cleanMedia(b.images);for(let i=0;i<media.length;i++)await c.sql`INSERT INTO public.autos_vehicle_images(vehicle_id,url,media_type,sort_order) VALUES(${id},${media[i].url},${media[i].mediaType},${i})`;
 return NextResponse.json({success:true});
 }catch(e){console.error("Autos vehicles PATCH",e);return fail("Vehicle could not be updated.",500);}
}
export async function DELETE(req:NextRequest){
 try{const c=await ctx();if(!c)return fail("Not authorised",403);const id=req.nextUrl.searchParams.get("id")||"";
 const rows=await c.sql`UPDATE public.autos_vehicles SET is_active=false,updated_at=now() WHERE id=${id} AND company_id=${c.companyId} RETURNING id`;
 if(!rows.length)return fail("Vehicle not found.",404);return NextResponse.json({success:true});
 }catch(e){console.error("Autos vehicles DELETE",e);return fail("Vehicle could not be archived.",500);}
}