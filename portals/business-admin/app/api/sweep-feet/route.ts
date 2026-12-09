import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { auth } from "@/lib/auth/server";

export const runtime = "nodejs";
type Body = Record<string, unknown>;
const str = (v: unknown) => typeof v === "string" ? v.trim() : "";
const nullable = (v: unknown) => str(v) || null;
const serviceStatuses = ["ENQUIRY","INSPECTION_SCHEDULED","INSPECTED","QUOTED","AWAITING_APPROVAL","APPROVED","IN_PROGRESS","COMPLETED","CANCELLED"];
const orderStatuses = ["PENDING_PAYMENT","PAID","PROCESSING","DISPATCHED","DELIVERED","CANCELLED","REFUND_PENDING","REFUNDED"];
function validStatus(value: string, allowed: string[]) { if (!allowed.includes(value)) throw new Error("Choose a valid status."); return value; }
function dateValue(v: unknown) { const raw=str(v); if(!raw)return null; const d=new Date(raw); if(Number.isNaN(d.getTime()))throw new Error("Enter a valid date and time."); return d; }
function nairaToKobo(v: unknown) { const raw=str(v); const n=Number(raw||0); if(!Number.isFinite(n)||n<0)throw new Error("Enter a valid non-negative price."); return BigInt(Math.round(n*100)).toString(); }
function stockValue(v: unknown) { const raw=str(v); const n=Number(raw); if(!raw||!Number.isInteger(n)||n<0)throw new Error("Stock must be a non-negative whole number."); return n; }
function escapeHtml(value: string) { return value.replace(/[&<>"\']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", "\"":"&quot;", "\'":"&#39;" }[char] ?? char)); }
async function sendPaymentConfirmationEmail(sql: any, orderId: string) {
  if (!process.env.RESEND_API_KEY) return;
  const rows = await sql`SELECT o."reference",o."customerName",o."customerEmail",o."totalKobo",b."name" AS "businessName" FROM public."Order" o JOIN public."Business" b ON b."id"=o."businessId" WHERE o."id"=${orderId} LIMIT 1`;
  const order = rows[0]; if (!order?.customerEmail) return;
  const amount = new Intl.NumberFormat("en-NG", { style:"currency", currency:"NGN", maximumFractionDigits:2 }).format(Number(order.totalKobo)/100);
  const reference = String(order.reference);
  const html = `<div style="font-family:Arial,sans-serif;color:#171717;max-width:600px;margin:auto;line-height:1.6"><h1 style="font-size:24px">Payment confirmed</h1><p>Hello ${escapeHtml(String(order.customerName))},</p><p>We have confirmed your payment for your order with <strong>${escapeHtml(String(order.businessName))}</strong>.</p><p><strong>Tracking code:</strong> ${escapeHtml(reference)}<br><strong>Amount received:</strong> ${amount}<br><strong>Payment status:</strong> Confirmed</p><p>To track your order, visit <a href="https://you-i-group-platform-production.up.railway.app/customer#track-order">your order tracking page</a> and enter this tracking code together with the phone number used at checkout.</p><p>Regards,<br>You &amp; I Group</p></div>`;
  const response = await fetch("https://api.resend.com/emails", { method:"POST", headers:{ Authorization:`Bearer ${process.env.RESEND_API_KEY}`, "Content-Type":"application/json" }, body:JSON.stringify({ from:"You & I Group <orders@notify.youandicreation.site>", to:[String(order.customerEmail)], subject:`Payment confirmed — tracking code ${reference}`, html }) });
  if (!response.ok) console.error("Payment confirmation email was not accepted by Resend", response.status, await response.text());
}

async function context() {
  const {data}=await auth.getSession(); const email=data?.user?.email?.toLowerCase()||"";
  const allowed=[...(process.env.PORTAL_ADMIN_EMAILS||"").split(","),...(process.env.PORTAL_GROUP_ADMIN_EMAILS||"").split(",")].map(x=>x.trim().toLowerCase()).filter(Boolean);
  if(!email||!allowed.includes(email))return {response:NextResponse.json({error:"Not authorised."},{status:403})};
  if(process.env.PORTAL_BUSINESS_SLUG!=="sweep-feet")return {response:NextResponse.json({error:"Sweep Feet portal only."},{status:403})};
  if(!process.env.DATABASE_URL)return {response:NextResponse.json({error:"Database is not configured."},{status:500})};
  const sql=neon(process.env.DATABASE_URL);
  const rows=await sql`SELECT "id" FROM public."Business" WHERE "slug"='sweep-feet' AND "isActive"=true LIMIT 1` as any[];
  if(!rows.length)return {response:NextResponse.json({error:"Sweep Feet business is not provisioned."},{status:404})};
  return {sql,businessId:String(rows[0].id)};
}
export async function GET() {
  try {
    const ctx=await context(); if("response" in ctx)return ctx.response;
    const [services,products,orders,customers]=await Promise.all([
      ctx.sql`SELECT "id","reference","customerName","customerPhone","customerEmail","serviceName","description","status","inspectionAt",CAST("quotationKobo" AS TEXT) AS "quotationKobo","quotationNotes","createdAt","updatedAt" FROM public."ServiceRequest" WHERE "businessId"=${ctx.businessId} ORDER BY "updatedAt" DESC`,
      ctx.sql`SELECT p."id",p."sku",p."name",p."description",CAST(p."priceKobo" AS TEXT) AS "priceKobo",p."stock",p."isActive",p."createdAt",p."updatedAt",c."name" AS "categoryName",c."slug" AS "categorySlug" FROM public."Product" p LEFT JOIN public."Category" c ON c."id"=p."categoryId" WHERE p."businessId"=${ctx.businessId} ORDER BY p."updatedAt" DESC`,
      ctx.sql`SELECT o."id",o."reference",o."customerName",o."customerPhone",o."customerEmail",o."status",o."currency",CAST(o."totalKobo" AS TEXT) AS "totalKobo",o."deliveryAddress",o."createdAt",o."updatedAt" FROM public."Order" o WHERE o."businessId"=${ctx.businessId} ORDER BY o."createdAt" DESC`,
      ctx.sql`SELECT "id","name","email","phone" FROM (SELECT DISTINCT c."id",c."name",c."email",c."phone" FROM public."Customer" c WHERE EXISTS (SELECT 1 FROM public."Order" o WHERE o."customerId"=c."id" AND o."businessId"=${ctx.businessId}) OR EXISTS (SELECT 1 FROM public."ServiceRequest" s WHERE s."customerId"=c."id" AND s."businessId"=${ctx.businessId}) UNION SELECT DISTINCT ('service_'||s."id") AS "id",s."customerName" AS "name",s."customerEmail" AS "email",s."customerPhone" AS "phone" FROM public."ServiceRequest" s WHERE s."businessId"=${ctx.businessId}) AS business_customers ORDER BY "name"`
    ]);
    const productIds=products.map((p:any)=>String(p.id));
    const images=productIds.length?await ctx.sql`SELECT pi."productId",pi."url",pi."altText",pi."sortOrder" FROM public."ProductImage" pi JOIN public."Product" p ON p."id"=pi."productId" WHERE p."businessId"=${ctx.businessId} ORDER BY pi."sortOrder" ASC`:[];
    const variants=productIds.length?await ctx.sql`SELECT v."productId",v."id",v."sku",v."size",v."color",CAST(v."priceKobo" AS TEXT) AS "priceKobo",v."stock",v."isActive" FROM public."ProductVariant" v JOIN public."Product" p ON p."id"=v."productId" WHERE p."businessId"=${ctx.businessId} ORDER BY v."createdAt" ASC`:[];
    const productsWithImages=products.map((p:any)=>({...p,images:images.filter((image:any)=>String(image.productId)===String(p.id)).map((image:any)=>({url:image.url,altText:image.altText})),variants:variants.filter((v:any)=>String(v.productId)===String(p.id))}));
    return NextResponse.json({services,products:productsWithImages,orders,customers});
  } catch(error){console.error("Sweep Feet workspace load failed",error);return NextResponse.json({error:"Unable to load Sweep Feet records."},{status:500});}
}
export async function POST(request:Request) {
  try {
    const ctx=await context();if("response" in ctx)return ctx.response;
    const b=await request.json() as Body;const resource=str(b.resource);const id="sf_"+randomUUID();const sql=ctx.sql;const businessId=ctx.businessId;
    if(resource==="services"){
      const customerName=str(b.customerName),customerPhone=str(b.customerPhone),serviceName=str(b.serviceName);
      if(!customerName||!customerPhone||!serviceName)throw new Error("Customer name, phone number and service are required.");
      const reference="SF-"+Date.now().toString(36).toUpperCase();
      const rows=await sql`INSERT INTO public."ServiceRequest" ("id","businessId","reference","customerName","customerPhone","customerEmail","serviceName","description","status","inspectionAt","quotationKobo","quotationNotes") VALUES (${id},${businessId},${reference},${customerName},${customerPhone},${nullable(b.customerEmail)},${serviceName},${str(b.description)},${validStatus(str(b.status)||"ENQUIRY",serviceStatuses)},${dateValue(b.inspectionAt)},${b.quotationNaira?BigInt(nairaToKobo(b.quotationNaira)):null},${nullable(b.quotationNotes)}) RETURNING *`;
      return NextResponse.json({record:rows[0]},{status:201});
    }
    if(resource==="products"){
      const sku=str(b.sku),name=str(b.name),categoryName=str(b.categoryName);if(!sku||!name)throw new Error("Product SKU and name are required.");
      const duplicate=await sql`SELECT "name" FROM public."Product" WHERE "businessId"=${businessId} AND LOWER("sku")=LOWER(${sku}) LIMIT 1`;
      if(duplicate.length)throw new Error(`SKU "${sku}" is already assigned to ${String(duplicate[0].name)}. Enter a different SKU for this product.`);
      const images=Array.isArray(b.images)?b.images.map((v:unknown)=>str(v)).filter(Boolean):[];
      if(images.length<1||images.length>4)throw new Error("Add between one and four product picture URLs.");
      let categoryId:string|null=null;
      if(categoryName){const categorySlug=categoryName.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");const categories=await sql`INSERT INTO public."Category" ("id","businessId","name","slug") VALUES (${"sf_cat_"+categorySlug.replace(/-/g,"_")},${businessId},${categoryName},${categorySlug}) ON CONFLICT ("businessId","slug") DO UPDATE SET "name"=EXCLUDED."name" RETURNING "id"`;categoryId=String(categories[0].id);}
      const rows=await sql`INSERT INTO public."Product" ("id","businessId","categoryId","sku","name","description","priceKobo","stock","isActive","createdAt","updatedAt") VALUES (${id},${businessId},${categoryId},${sku},${name},${str(b.description)},${nairaToKobo(b.priceNaira)},${stockValue(b.stock)},true,NOW(),NOW()) RETURNING "id","sku","name","description",CAST("priceKobo" AS TEXT) AS "priceKobo","stock","isActive"`;
      for(let i=0;i<images.length;i++)await sql`INSERT INTO public."ProductImage" ("id","productId","url","altText","sortOrder") VALUES (${"sf_img_"+randomUUID()},${id},${images[i]},${name},${i})`;
      const variants=Array.isArray(b.variants)?b.variants as Body[]:[];
      for(const variant of variants){
        const variantSku=str(variant.sku),size=str(variant.size);
        if(!variantSku||!size)throw new Error("Every size needs a size label and its own SKU.");
        await sql`INSERT INTO public."ProductVariant" ("id","productId","sku","size","priceKobo","stock","isActive") VALUES (${"sf_var_"+randomUUID()},${id},${variantSku},${size},${nairaToKobo(variant.priceNaira)},${stockValue(variant.stock)},true)`;
      }
      return NextResponse.json({record:{...rows[0],categoryName,images:images.map(url=>({url,altText:name}))}},{status:201});
    }
    return NextResponse.json({error:"Unknown Sweep Feet record type."},{status:400});
  }catch(error){const message=error instanceof Error?error.message:"Unable to create record.";return NextResponse.json({error:message},{status:400});}
}
export async function PATCH(request:Request) {
  try {
    const ctx=await context();if("response" in ctx)return ctx.response;
    const b=await request.json() as Body;const resource=str(b.resource),id=str(b.id);if(!id)return NextResponse.json({error:"Record ID is required."},{status:400});
    const sql=ctx.sql,businessId=ctx.businessId;
    if(resource==="services"){
      const rows=await sql`UPDATE public."ServiceRequest" SET "customerName"=${str(b.customerName)},"customerPhone"=${str(b.customerPhone)},"customerEmail"=${nullable(b.customerEmail)},"serviceName"=${str(b.serviceName)},"description"=${str(b.description)},"status"=${validStatus(str(b.status),serviceStatuses)},"inspectionAt"=${dateValue(b.inspectionAt)},"quotationKobo"=${b.quotationNaira?BigInt(nairaToKobo(b.quotationNaira)):null},"quotationNotes"=${nullable(b.quotationNotes)},"updatedAt"=NOW() WHERE "id"=${id} AND "businessId"=${businessId} RETURNING "id","reference","customerName","customerPhone","customerEmail","serviceName","description","status","inspectionAt",CAST("quotationKobo" AS TEXT) AS "quotationKobo","quotationNotes","updatedAt"`;
      if(!rows.length)throw new Error("Service enquiry not found.");return NextResponse.json({record:rows[0]});
    }
    if(resource==="products"){
      const sku=str(b.sku),name=str(b.name),categoryName=str(b.categoryName);if(!sku||!name)throw new Error("Product SKU and name are required.");
      const images=Array.isArray(b.images)?b.images.map((v:unknown)=>str(v)).filter(Boolean):[];
      if(images.length>4)throw new Error("A product can have up to four pictures.");
      let categoryId:string|null=null;
      if(categoryName){const categorySlug=categoryName.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");const categories=await sql`INSERT INTO public."Category" ("id","businessId","name","slug") VALUES (${"sf_cat_"+categorySlug.replace(/-/g,"_")},${businessId},${categoryName},${categorySlug}) ON CONFLICT ("businessId","slug") DO UPDATE SET "name"=EXCLUDED."name" RETURNING "id"`;categoryId=String(categories[0].id);}
      const rows=await sql`UPDATE public."Product" SET "categoryId"=${categoryId},"sku"=${sku},"name"=${name},"description"=${str(b.description)},"priceKobo"=${nairaToKobo(b.priceNaira)},"stock"=${stockValue(b.stock)},"isActive"=${b.isActive!==false},"updatedAt"=NOW() WHERE "id"=${id} AND "businessId"=${businessId} RETURNING "id","sku","name","description",CAST("priceKobo" AS TEXT) AS "priceKobo","stock","isActive","updatedAt"`;
      if(!rows.length)throw new Error("Product not found.");
      await sql`DELETE FROM public."ProductImage" WHERE "productId"=${id}`;
      await sql`DELETE FROM public."ProductVariant" WHERE "productId"=${id}`;
      for(let i=0;i<images.length;i++)await sql`INSERT INTO public."ProductImage" ("id","productId","url","altText","sortOrder") VALUES (${"sf_img_"+randomUUID()},${id},${images[i]},${name},${i})`;
      const variants=Array.isArray(b.variants)?b.variants as Body[]:[];
      for(const variant of variants){
        const variantSku=str(variant.sku),size=str(variant.size);
        if(!variantSku||!size)throw new Error("Every size needs a size label and its own SKU.");
        await sql`INSERT INTO public."ProductVariant" ("id","productId","sku","size","priceKobo","stock","isActive") VALUES (${"sf_var_"+randomUUID()},${id},${variantSku},${size},${nairaToKobo(variant.priceNaira)},${stockValue(variant.stock)},true)`;
      }
      return NextResponse.json({record:{...rows[0],categoryName,images:images.map(url=>({url,altText:name}))}});
    }
    if(resource==="orders"){
      const status=validStatus(str(b.status),orderStatuses);
      const before=await sql`SELECT "id","status" FROM public."Order" WHERE "id"=${id} AND "businessId"=${businessId} LIMIT 1`;
      if(!before.length)throw new Error("Order not found.");
      const wasPaid=String(before[0].status)==="PAID";
      const rows=await sql`UPDATE public."Order" SET "status"=${status},"updatedAt"=NOW() WHERE "id"=${id} AND "businessId"=${businessId} RETURNING "id","reference","status"`;
      const order=rows[0];
      await sql`INSERT INTO public."OrderStatusUpdate" ("id","orderId","status","note","visibleToCustomer","createdAt") VALUES (${"osu_"+randomUUID()},${id},${status},${status==="PAID"?"Your payment has been confirmed. Your tracking code is "+String(order.reference)+".":"Your order status has been updated to "+status.replace(/_/g," ").toLowerCase()+"."},TRUE,NOW())`;
      if(status==="PAID"&&!wasPaid){
        try { await sendPaymentConfirmationEmail(sql,id); }
        catch(emailError){ console.error("Payment confirmation email failed",emailError); }
      }
      return NextResponse.json({record:order});
    }
    return NextResponse.json({error:"Unknown Sweep Feet record type."},{status:400});
  }catch(error){const message=error instanceof Error?error.message:"Unable to update record.";return NextResponse.json({error:message},{status:400});}
}
