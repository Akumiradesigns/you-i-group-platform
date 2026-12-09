import {NextRequest,NextResponse} from "next/server";
import {randomUUID} from "node:crypto";
import {neon} from "@neondatabase/serverless";
import {auth} from "@/lib/auth/server";
export const runtime="nodejs";
const statuses=["PENDING_PAYMENT","PAID","PROCESSING","DISPATCHED","DELIVERED","CANCELLED","REFUND_PENDING","REFUNDED"];
const esc=(v:string)=>v.replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]??ch));
async function context(){
 const {data}=await auth.getSession(),email=data?.user?.email?.toLowerCase()||"";
 const businessAdmins=(process.env.PORTAL_ADMIN_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
 const groupAdmins=(process.env.PORTAL_GROUP_ADMIN_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
 if(!email||(!groupAdmins.includes(email)&&!(businessAdmins.includes(email)&&process.env.PORTAL_BUSINESS_SLUG==="autos")))return {response:NextResponse.json({error:"Not authorised."},{status:403})};
 if(!process.env.DATABASE_URL)return {response:NextResponse.json({error:"Database is not configured."},{status:500})};
 const sql=neon(process.env.DATABASE_URL),rows=await sql`SELECT "id" FROM public."Business" WHERE "slug"='autos' AND "isActive"=true LIMIT 1`;
 if(!rows.length)return {response:NextResponse.json({error:"Autos business is not provisioned."},{status:404})};
 await sql`ALTER TABLE public."Order" ADD COLUMN IF NOT EXISTS "deliveryExpectedAt" TIMESTAMPTZ`;
 await sql`ALTER TABLE public."Order" ADD COLUMN IF NOT EXISTS "deliveryNotes" TEXT`;
 return {sql,businessId:String(rows[0].id)};
}
export async function GET(){
 try{const c=await context();if("response" in c)return c.response;
 const rows=await c.sql`SELECT o."id",o."reference",o."customerName",o."customerEmail",o."customerPhone",o."deliveryAddress",o."deliveryExpectedAt",o."deliveryNotes",o."status",CAST(o."totalKobo" AS TEXT) AS "totalKobo",o."createdAt",o."updatedAt",COALESCE(json_agg(json_build_object('name',i."productName",'quantity',i."quantity",'lineTotalKobo',i."lineTotalKobo"::text,'sku',i."sku")) FILTER(WHERE i."id" IS NOT NULL),'[]'::json) AS items FROM public."Order" o LEFT JOIN public."OrderItem" i ON i."orderId"=o."id" WHERE o."businessId"=${c.businessId} GROUP BY o."id" ORDER BY o."createdAt" DESC LIMIT 500`;
 return NextResponse.json({orders:rows});
 }catch(e){console.error("Autos customer orders GET",e);return NextResponse.json({error:"Unable to load Autos orders."},{status:500});}
}
export async function PATCH(req:NextRequest){
 try{const c=await context();if("response" in c)return c.response;const b=await req.json(),id=typeof b.id==="string"?b.id:"",status=typeof b.status==="string"?b.status:"";
 if(!id||!statuses.includes(status))return NextResponse.json({error:"Choose a valid order and status."},{status:400});
 const deliveryExpectedAt=typeof b.deliveryExpectedAt==="string"&&b.deliveryExpectedAt.trim()?b.deliveryExpectedAt.trim():null,deliveryNotes=typeof b.deliveryNotes==="string"?b.deliveryNotes.trim().slice(0,2000):undefined,deliveryAddress=typeof b.deliveryAddress==="string"?b.deliveryAddress.trim().slice(0,1000):undefined;
 const before=await c.sql`SELECT "id","reference","status","customerName","customerEmail","totalKobo" FROM public."Order" WHERE "id"=${id} AND "businessId"=${c.businessId} LIMIT 1`;
 if(!before.length)return NextResponse.json({error:"Order not found."},{status:404});
 const previous=String(before[0].status);
 await c.sql`UPDATE public."Order" SET "status"=${status}, "deliveryExpectedAt"=COALESCE(${deliveryExpectedAt}::timestamptz,"deliveryExpectedAt"), "deliveryNotes"=COALESCE(${deliveryNotes===undefined?null:deliveryNotes},"deliveryNotes"), "deliveryAddress"=COALESCE(${deliveryAddress===undefined?null:deliveryAddress},"deliveryAddress"), "updatedAt"=NOW() WHERE "id"=${id} AND "businessId"=${c.businessId}`;
 if(deliveryExpectedAt||deliveryNotes!==undefined||deliveryAddress!==undefined){const summary=[deliveryExpectedAt?"Expected delivery: "+new Date(deliveryExpectedAt).toLocaleString("en-NG"):"",deliveryAddress?"Delivery address: "+deliveryAddress:"",deliveryNotes?"Delivery notes: "+deliveryNotes:""].filter(Boolean).join(" · ");if(summary)await c.sql`INSERT INTO public."OrderStatusUpdate" ("id","orderId","status","note","visibleToCustomer","createdAt") VALUES (${"autos_delivery_"+randomUUID()},${id},${status},${summary},TRUE,NOW())`; }
 await c.sql`INSERT INTO public."OrderStatusUpdate" ("id","orderId","status","note","visibleToCustomer","createdAt") VALUES (${"autos_osu_"+randomUUID()},${id},${status},${"YOU & I Autos updated your order to "+status.replaceAll("_"," ").toLowerCase()+"."},TRUE,NOW())`;
 const vehicleRows=await c.sql`SELECT i."sku" FROM public."OrderItem" i WHERE i."orderId"=${id} AND i."sku" LIKE 'VEH-%'`;
 for(const row of vehicleRows){const vehicleId=String(row.sku).slice(4);if(status==="DELIVERED")await c.sql`UPDATE public."Vehicle" SET "availability"='SOLD',"updatedAt"=NOW() WHERE "id"=${vehicleId} AND "businessId"=${c.businessId}`;else if(status==="CANCELLED")await c.sql`UPDATE public."Vehicle" SET "availability"='AVAILABLE',"updatedAt"=NOW() WHERE "id"=${vehicleId} AND "businessId"=${c.businessId} AND "availability"='RESERVED'`;}
 if(status==="PAID"&&previous!=="PAID"&&before[0].customerEmail&&process.env.RESEND_API_KEY){
  try{const amount=new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",maximumFractionDigits:2}).format(Number(before[0].totalKobo)/100),ref=String(before[0].reference),name=String(before[0].customerName);
   const html="<div style='font-family:Arial,sans-serif;color:#171717;max-width:600px;margin:auto;line-height:1.6'><h1>Payment confirmed</h1><p>Hello "+esc(name)+",</p><p>YOU &amp; I Autos has confirmed payment for your vehicle order.</p><p><strong>Tracking code:</strong> "+esc(ref)+"<br><strong>Amount:</strong> "+amount+"<br><strong>Status:</strong> Payment confirmed</p><p>Track your order at <a href='https://you-i-group-platform-production.up.railway.app/customer#track-order'>your order tracking page</a> using this code and the phone number used when ordering.</p><p>Our team will coordinate documentation and delivery or collection with you.</p></div>";
   const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({from:"You & I Group <orders@notify.youandicreation.site>",to:[String(before[0].customerEmail)],subject:"Payment confirmed — tracking code "+ref,html})});
   if(!response.ok)console.error("Autos payment email rejected",response.status,await response.text());
  }catch(emailError){console.error("Autos payment email failed",emailError);}
 }
 return NextResponse.json({success:true});
 }catch(e){console.error("Autos order update",e);return NextResponse.json({error:"Unable to update Autos order."},{status:500});}
}