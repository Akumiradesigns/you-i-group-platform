import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { getBusinessForSlug } from "@/lib/auth/business-access";
import { sendCustomerEmail } from "@/lib/notifications/customer-email";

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

async function context() {
  const result = await getBusinessForSlug("sweep-feet");
  if (!result.ok) {
    return { response: NextResponse.json({ error: result.error }, { status: result.status }) };
  }
  if (!process.env.DATABASE_URL) {
    return { response: NextResponse.json({ error: "Database is not configured." }, { status: 500 }) };
  }
  const sql = neon(process.env.DATABASE_URL);
  await sql`ALTER TABLE public."ServiceRequest" ADD COLUMN IF NOT EXISTS "customerEmail" TEXT`;
  return { sql, businessId: result.business.id };
}
export async function GET() {
  try {
    const ctx=await context(); if("response" in ctx)return ctx.response;
    const [services,products,orders,customers,categories]=await Promise.all([
      ctx.sql`SELECT "id","reference","customerName","customerPhone","customerEmail","serviceName","description","status","inspectionAt",CAST("quotationKobo" AS TEXT) AS "quotationKobo","quotationNotes","createdAt","updatedAt" FROM public."ServiceRequest" WHERE "businessId"=${ctx.businessId} ORDER BY "updatedAt" DESC`,
      ctx.sql`SELECT p."id",p."sku",p."name",p."description",CAST(p."priceKobo" AS TEXT) AS "priceKobo",p."stock",p."isActive",p."createdAt",p."updatedAt",c."name" AS "categoryName",c."slug" AS "categorySlug" FROM public."Product" p LEFT JOIN public."Category" c ON c."id"=p."categoryId" WHERE p."businessId"=${ctx.businessId} ORDER BY p."updatedAt" DESC`,
      ctx.sql`SELECT o."id",o."reference",o."customerName",o."customerPhone",o."customerEmail",o."status",o."currency",CAST(o."totalKobo" AS TEXT) AS "totalKobo",o."deliveryAddress",o."createdAt",o."updatedAt" FROM public."Order" o WHERE o."businessId"=${ctx.businessId} ORDER BY o."createdAt" DESC`,
      ctx.sql`SELECT "id","name","email","phone" FROM (SELECT DISTINCT c."id",c."name",c."email",c."phone" FROM public."Customer" c WHERE EXISTS (SELECT 1 FROM public."Order" o WHERE o."customerId"=c."id" AND o."businessId"=${ctx.businessId}) OR EXISTS (SELECT 1 FROM public."ServiceRequest" s WHERE s."customerId"=c."id" AND s."businessId"=${ctx.businessId}) UNION SELECT DISTINCT ('service_'||s."id") AS "id",s."customerName" AS "name",NULL::text AS "email",s."customerPhone" AS "phone" FROM public."ServiceRequest" s WHERE s."businessId"=${ctx.businessId}) AS business_customers ORDER BY "name"`,
      ctx.sql`SELECT "name" FROM public."Category" WHERE "businessId"=${ctx.businessId} ORDER BY "name"`,
    ]);
    const productIds=products.map((p:any)=>String(p.id));
    const images=productIds.length?await ctx.sql`SELECT pi."productId",pi."url",pi."altText",pi."sortOrder" FROM public."ProductImage" pi JOIN public."Product" p ON p."id"=pi."productId" WHERE p."businessId"=${ctx.businessId} ORDER BY pi."sortOrder" ASC`:[];
    const variants=productIds.length?await ctx.sql`SELECT v."productId",v."id",v."sku",v."size",v."color",CAST(v."priceKobo" AS TEXT) AS "priceKobo",v."stock",v."isActive" FROM public."ProductVariant" v JOIN public."Product" p ON p."id"=v."productId" WHERE p."businessId"=${ctx.businessId} AND v."isActive"=true ORDER BY v."createdAt" ASC`:[];
    const bucket = process.env.SWEEP_FEET_IMAGE_BUCKET || process.env.GROUP_UPLOAD_BUCKET;
    const publicBase = process.env.RAILWAY_PUBLIC_DOMAIN ? "https://" + process.env.RAILWAY_PUBLIC_DOMAIN : "";
    const productsWithImages=products.map((p:any)=>({...p,images:images.filter((image:any)=>String(image.productId)===String(p.id)).map((image:any)=>{
      let url=String(image.url);
      // Older uploads stored the private S3 API URL. Convert those to the public read-only image proxy.
      try {
        const parsed=new URL(url);
        const segments=parsed.pathname.split("/").filter(Boolean);
        const bucketIndex=bucket?segments.indexOf(bucket):-1;
        if(bucketIndex>=0){
          const key=segments.slice(bucketIndex+1).join("/");
          if(/^businesses\/[A-Za-z0-9_-]+\/products\/[A-Za-z0-9._-]+$/.test(key) && publicBase) {
            url=publicBase+"/api/sweep-feet/image?key="+encodeURIComponent(key);
          }
        }
      } catch {}
      return {url,altText:image.altText};
    }),variants:variants.filter((v:any)=>String(v.productId)===String(p.id))}));
    return NextResponse.json({services,products:productsWithImages,orders,customers,categories:categories.map((c:any)=>String(c.name))});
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
      const customerEmail=nullable(b.customerEmail);
      const rows=await sql`INSERT INTO public."ServiceRequest" ("id","businessId","reference","customerName","customerPhone","customerEmail","serviceName","description","status","inspectionAt","quotationKobo","quotationNotes") VALUES (${id},${businessId},${reference},${customerName},${customerPhone},${customerEmail},${serviceName},${str(b.description)},${validStatus(str(b.status)||"ENQUIRY",serviceStatuses)},${dateValue(b.inspectionAt)},${b.quotationNaira?BigInt(nairaToKobo(b.quotationNaira)):null},${nullable(b.quotationNotes)}) RETURNING *`;
      if(customerEmail) await sendCustomerEmail({to:customerEmail,subject:"Sweep Feet — service request received",heading:"We have received your service request",message:`Hello ${customerName}, Sweep Feet Cleaning Services has recorded your request. Our team will contact you to coordinate the next step.`,details:[`Service: ${serviceName}`,`Reference: ${reference}`]});
      return NextResponse.json({record:rows[0]},{status:201});
    }
    if(resource==="products"){
      const sku=str(b.sku),name=str(b.name),categoryName=str(b.categoryName);if(!sku||!name)throw new Error("Product SKU and name are required.");
      const duplicate=await sql`SELECT "name" FROM public."Product" WHERE "businessId"=${businessId} AND LOWER("sku")=LOWER(${sku}) LIMIT 1`;
      if(duplicate.length)throw new Error(`SKU "${sku}" is already assigned to ${String(duplicate[0].name)}. Enter a different SKU for this product.`);
      const images=Array.isArray(b.images)?b.images.map((v:unknown)=>str(v)).filter(Boolean):[];
      if(images.length<1||images.length>10)throw new Error("Add between one and ten product picture URLs.");
      if(!categoryName)throw new Error("Select a cleaning product category.");
      const categoryRows=await sql`SELECT "id" FROM public."Category" WHERE "businessId"=${businessId} AND "name"=${categoryName} LIMIT 1`;
      if(!categoryRows.length)throw new Error("Select one of the existing Sweep Feet categories.");
      const categoryId=String(categoryRows[0].id);
      const rows=await sql`INSERT INTO public."Product" ("id","businessId","categoryId","sku","name","description","priceKobo","stock","isActive","createdAt","updatedAt") VALUES (${id},${businessId},${categoryId},${sku},${name},${str(b.description)},${nairaToKobo(b.priceNaira)},${stockValue(b.stock)},true,NOW(),NOW()) RETURNING "id","sku","name","description",CAST("priceKobo" AS TEXT) AS "priceKobo","stock","isActive"`;
      for(let i=0;i<images.length;i++)await sql`INSERT INTO public."ProductImage" ("id","productId","url","altText","sortOrder") VALUES (${"sf_img_"+randomUUID()},${id},${images[i]},${name},${i})`;
      const variants=Array.isArray(b.variants)?b.variants as Body[]:[];
      if (variants.length) {
        let variantsTotal = 0;
        for(const variant of variants){
          const variantSku=str(variant.sku),size=str(variant.size),variantStock=stockValue(variant.stock);
          if(!variantSku||!size)throw new Error("Every size needs a size label and its own SKU.");
          const variantId="sf_var_"+randomUUID();
          variantsTotal += variantStock;
          await sql`INSERT INTO public."ProductVariant" ("id","productId","sku","size","priceKobo","stock","isActive","updatedAt") VALUES (${variantId},${id},${variantSku},${size},${nairaToKobo(variant.priceNaira)},${variantStock},true,NOW())`;
          if (variantStock > 0) await sql`INSERT INTO public."InventoryMovement" ("id","businessId","productId","productVariantId","movementType","quantityDelta","reference","notes","occurredAt","createdAt") VALUES (${"sf_mov_"+randomUUID()},${businessId},${id},${variantId},'OPENING_BALANCE'::"InventoryMovementType",${variantStock},'New Sweep Feet product option','Initial stock entered when creating this product option.',NOW(),NOW())`;
        }
        await sql`UPDATE public."Product" SET "stock"=${variantsTotal},"updatedAt"=NOW() WHERE "id"=${id} AND "businessId"=${businessId}`;
      } else if (stockValue(b.stock) > 0) {
        await sql`INSERT INTO public."InventoryMovement" ("id","businessId","productId","movementType","quantityDelta","reference","notes","occurredAt","createdAt") VALUES (${"sf_mov_"+randomUUID()},${businessId},${id},'OPENING_BALANCE'::"InventoryMovementType",${stockValue(b.stock)},'New Sweep Feet product','Initial stock entered when creating this product.',NOW(),NOW())`;
      }
      return NextResponse.json({record:{...rows[0],stock:variants.length?variants.reduce((sum,variant)=>sum+stockValue(variant.stock),0):stockValue(b.stock),categoryName,images:images.map(url=>({url,altText:name}))}},{status:201});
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
      const previous=await sql`SELECT "status","customerEmail","customerName","serviceName","reference" FROM public."ServiceRequest" WHERE "id"=${id} AND "businessId"=${businessId} LIMIT 1`;
      const rows=await sql`UPDATE public."ServiceRequest" SET "customerName"=${str(b.customerName)},"customerPhone"=${str(b.customerPhone)},"customerEmail"=${nullable(b.customerEmail)},"serviceName"=${str(b.serviceName)},"description"=${str(b.description)},"status"=${validStatus(str(b.status),serviceStatuses)},"inspectionAt"=${dateValue(b.inspectionAt)},"quotationKobo"=${b.quotationNaira?BigInt(nairaToKobo(b.quotationNaira)):null},"quotationNotes"=${nullable(b.quotationNotes)},"updatedAt"=NOW() WHERE "id"=${id} AND "businessId"=${businessId} RETURNING "id","reference","customerName","customerPhone","customerEmail","serviceName","description","status","inspectionAt",CAST("quotationKobo" AS TEXT) AS "quotationKobo","quotationNotes","updatedAt"`;
      if(!rows.length)throw new Error("Service enquiry not found.");
      const recipient=nullable(b.customerEmail)||String(previous[0]?.customerEmail||"");
      if(recipient && previous[0]?.status!==String(rows[0].status)) await sendCustomerEmail({to:recipient,subject:"Sweep Feet — service update",heading:"Your cleaning service request has been updated",message:`Hello ${String(rows[0].customerName)}, Sweep Feet has updated your service request.`,details:[`Service: ${String(rows[0].serviceName)}`,`Reference: ${String(rows[0].reference)}`,`Status: ${String(rows[0].status).replaceAll("_"," ")}`]});
      return NextResponse.json({record:rows[0]});
    }
    if(resource==="products"){
      const sku=str(b.sku),name=str(b.name),categoryName=str(b.categoryName);if(!sku||!name)throw new Error("Product SKU and name are required.");
      const images=Array.isArray(b.images)?b.images.map((v:unknown)=>str(v)).filter(Boolean):[];
      if(images.length>10)throw new Error("A product can have up to ten pictures.");
      if(!categoryName)throw new Error("Select a cleaning product category.");
      const categoryRows=await sql`SELECT "id" FROM public."Category" WHERE "businessId"=${businessId} AND "name"=${categoryName} LIMIT 1`;
      if(!categoryRows.length)throw new Error("Select one of the existing Sweep Feet categories.");
      const categoryId=String(categoryRows[0].id);
      const rows=await sql`UPDATE public."Product" SET "categoryId"=${categoryId},"sku"=${sku},"name"=${name},"description"=${str(b.description)},"priceKobo"=${nairaToKobo(b.priceNaira)},"isActive"=${b.isActive!==false},"updatedAt"=NOW() WHERE "id"=${id} AND "businessId"=${businessId} RETURNING "id","sku","name","description",CAST("priceKobo" AS TEXT) AS "priceKobo","stock","isActive","updatedAt"`;
      if(!rows.length)throw new Error("Product not found.");
      await sql`DELETE FROM public."ProductImage" WHERE "productId"=${id}`;
      for(let i=0;i<images.length;i++)await sql`INSERT INTO public."ProductImage" ("id","productId","url","altText","sortOrder") VALUES (${"sf_img_"+randomUUID()},${id},${images[i]},${name},${i})`;
      // Preserve variant IDs and history. Variants omitted from the edit are archived,
      // not deleted; submitted variants are updated in place or inserted when new.
      const variants=Array.isArray(b.variants)?b.variants as Body[]:[];
      const existingVariants=await sql`SELECT "id" FROM public."ProductVariant" WHERE "productId"=${id}`;
      if (existingVariants.length === 0 && variants.length === 0) {
        const targetStock = stockValue(b.stock);
        const movementId = "sf_mov_" + randomUUID();
        await sql`
          WITH current_product AS (
            SELECT "id", "stock", (${targetStock} - "stock")::integer AS "delta"
            FROM public."Product" WHERE "id"=${id} AND "businessId"=${businessId}
              AND ${targetStock}>=(SELECT COALESCE(SUM(r."quantity"),0) FROM public."InventoryReservation" r WHERE r."productId"=public."Product"."id" AND r."status"='ACTIVE')
            FOR UPDATE
          ),
          changed AS (
            UPDATE public."Product" p SET "stock"=${targetStock},"updatedAt"=NOW()
            FROM current_product cp WHERE p."id"=cp."id"
            RETURNING p."id"
          ),
          logged AS (
            INSERT INTO public."InventoryMovement"
              ("id","businessId","productId","productVariantId","movementType","quantityDelta","reference","notes","occurredAt","createdAt")
            SELECT ${movementId},${businessId},cp."id",NULL,
              CASE WHEN cp."delta">=0 THEN 'ADJUSTMENT_INCREASE'::"InventoryMovementType" ELSE 'ADJUSTMENT_DECREASE'::"InventoryMovementType" END,
              cp."delta",'Legacy Sweep Feet product editor','Quantity changed through the existing product editor; logged automatically.',NOW(),NOW()
            FROM current_product cp INNER JOIN changed ch ON ch."id"=cp."id"
            WHERE cp."delta"<>0 RETURNING "id"
          )
          SELECT "id" FROM changed
        `;
      }
      const submittedIds=new Set(variants.map((variant)=>str(variant.id)).filter(Boolean));
      for(const existing of existingVariants){
        if(!submittedIds.has(String(existing.id))){
          await sql`UPDATE public."ProductVariant" SET "isActive"=false,"updatedAt"=NOW() WHERE "id"=${String(existing.id)} AND "productId"=${id}`;
        }
      }
      for(const variant of variants){
        const variantSku=str(variant.sku),size=str(variant.size),variantId=str(variant.id);
        if(!variantSku||!size)throw new Error("Every size needs a size label and its own SKU.");
        const variantPrice=nairaToKobo(variant.priceNaira),variantStock=stockValue(variant.stock);
        if(variantId){
          const movementId="sf_mov_"+randomUUID();
          const updated=await sql`
            WITH current_variant AS (
              SELECT v."id", v."stock" AS "oldStock", p."stock" AS "parentStock", (${variantStock} - v."stock")::integer AS "delta"
              FROM public."ProductVariant" v
              INNER JOIN public."Product" p ON p."id"=v."productId"
              WHERE v."id"=${variantId} AND v."productId"=${id} AND p."businessId"=${businessId}
                AND p."stock"+(${variantStock}-v."stock")>=(SELECT COALESCE(SUM(r."quantity"),0) FROM public."InventoryReservation" r WHERE r."productId"=p."id" AND r."status"='ACTIVE')
              FOR UPDATE OF v,p
            ),
            changed_variant AS (
              UPDATE public."ProductVariant" v
              SET "sku"=${variantSku},"size"=${size},"priceKobo"=${variantPrice},"stock"=${variantStock},"isActive"=true,"updatedAt"=NOW()
              FROM current_variant cv WHERE v."id"=cv."id" RETURNING v."id",v."productId"
            ),
            changed_product AS (
              UPDATE public."Product" p
              SET "stock"=p."stock"+(${variantStock}-(SELECT cv."oldStock" FROM current_variant cv)),"updatedAt"=NOW()
              FROM changed_variant cv WHERE p."id"=cv."productId" AND p."businessId"=${businessId}
              RETURNING p."id"
            ),
            logged AS (
              INSERT INTO public."InventoryMovement"
                ("id","businessId","productId","productVariantId","movementType","quantityDelta","reference","notes","occurredAt","createdAt")
              SELECT ${movementId},${businessId},${id},cv."id",
                CASE WHEN current_variant."delta">=0 THEN 'ADJUSTMENT_INCREASE'::"InventoryMovementType" ELSE 'ADJUSTMENT_DECREASE'::"InventoryMovementType" END,
                current_variant."delta",'Legacy Sweep Feet product editor',
                'Quantity changed through the existing product editor; logged automatically.',NOW(),NOW()
              FROM changed_variant cv CROSS JOIN current_variant
              INNER JOIN changed_product cp ON cp."id"=cv."productId"
              WHERE current_variant."delta"<>0 RETURNING "id"
            )
            SELECT cv."id" FROM changed_variant cv
          `;
          if(!updated.length)throw new Error("A selected product size does not belong to this product.");
        }else{
          const newVariantId="sf_var_"+randomUUID();
          const inserted=await sql`
            WITH new_variant AS (
              INSERT INTO public."ProductVariant" ("id","productId","sku","size","priceKobo","stock","isActive","updatedAt")
              VALUES (${newVariantId},${id},${variantSku},${size},${variantPrice},${variantStock},true,NOW())
              RETURNING "id","productId"
            ),
            changed_product AS (
              UPDATE public."Product" p SET "stock"=p."stock"+${variantStock},"updatedAt"=NOW()
              FROM new_variant nv WHERE p."id"=nv."productId" AND p."businessId"=${businessId}
              RETURNING p."id"
            ),
            logged AS (
              INSERT INTO public."InventoryMovement"
                ("id","businessId","productId","productVariantId","movementType","quantityDelta","reference","notes","occurredAt","createdAt")
              SELECT 'sf_mov_'||${randomUUID()},${businessId},${id},nv."id",'OPENING_BALANCE'::"InventoryMovementType",${variantStock},
                'New Sweep Feet product option','Initial stock entered when adding a product option.',NOW(),NOW()
              FROM new_variant nv INNER JOIN changed_product cp ON cp."id"=nv."productId"
              WHERE ${variantStock}>0 RETURNING "id"
            )
            SELECT "id" FROM new_variant
          `;
          if(!inserted.length)throw new Error("Could not add the new product option.");
        }
      }
      const refreshed=await sql`SELECT "id","sku","name","description",CAST("priceKobo" AS TEXT) AS "priceKobo","stock","isActive","updatedAt" FROM public."Product" WHERE "id"=${id} AND "businessId"=${businessId} LIMIT 1`;
      return NextResponse.json({record:{...refreshed[0],categoryName,images:images.map(url=>({url,altText:name}))}});
    }
    if(resource==="orders"){
      const status=validStatus(str(b.status),orderStatuses);
      const previous=await sql`SELECT "status","customerEmail","customerName","reference","totalKobo"::text AS "totalKobo" FROM public."Order" WHERE "id"=${id} AND "businessId"=${businessId} LIMIT 1`;
      const rows=await sql`UPDATE public."Order" SET "status"=${status},"updatedAt"=NOW() WHERE "id"=${id} AND "businessId"=${businessId} RETURNING "id","reference","status"`;
      if(!rows.length)throw new Error("Order not found.");
      if(previous[0]?.status!==status && previous[0]?.customerEmail) await sendCustomerEmail({to:String(previous[0].customerEmail),subject:"Sweep Feet — order status update",heading:status==="PAID"?"Your payment has been confirmed":"Your order status has been updated",message:`Hello ${String(previous[0].customerName||"there")}, Sweep Feet Cleaning Services has updated your product order.`,details:[`Order reference: ${String(previous[0].reference)}`,`Order total: ₦${(Number(previous[0].totalKobo)/100).toLocaleString("en-NG")}`,`Status: ${status.replaceAll("_"," ")}`]});
      return NextResponse.json({record:rows[0]});
    }
    return NextResponse.json({error:"Unknown Sweep Feet record type."},{status:400});
  }catch(error){const message=error instanceof Error?error.message:"Unable to update record.";return NextResponse.json({error:message},{status:400});}
}

export async function DELETE(request:Request) {
  try {
    const ctx=await context();if("response" in ctx)return ctx.response;
    const b=await request.json() as Body;
    const id=str(b.id);
    if(!id)return NextResponse.json({error:"Product ID is required."},{status:400});
    const sql=ctx.sql,businessId=ctx.businessId;
    const products=await sql`SELECT "id" FROM public."Product" WHERE "id"=${id} AND "businessId"=${businessId} LIMIT 1`;
    if(!products.length)return NextResponse.json({error:"Product not found."},{status:404});
    const linkedOrders=await sql`SELECT 1 FROM public."OrderItem" oi INNER JOIN public."Order" o ON o."id"=oi."orderId" WHERE oi."productId"=${id} AND o."businessId"=${businessId} LIMIT 1`;
    if(linkedOrders.length){
      await sql`UPDATE public."Product" SET "isActive"=false,"updatedAt"=NOW() WHERE "id"=${id} AND "businessId"=${businessId}`;
      return NextResponse.json({archived:true,message:"This product is linked to order history, so it has been archived and hidden from customers rather than permanently deleted."});
    }
    await sql`DELETE FROM public."Product" WHERE "id"=${id} AND "businessId"=${businessId}`;
    return NextResponse.json({deleted:true,message:"Product deleted."});
  } catch(error) {
    console.error("Sweep Feet product deletion failed",error);
    return NextResponse.json({error:"Unable to delete this product. It may have active stock reservations or related records."},{status:409});
  }
}
