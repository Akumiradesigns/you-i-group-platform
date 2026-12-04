import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getBusinessForSlug } from "@/lib/auth/business-access";
export const runtime="nodejs";
export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}){
 const access=await getBusinessForSlug("creation");
 if(!access.ok)return NextResponse.json({error:access.error},{status:access.status});
 if(access.business.role==="STAFF")return NextResponse.json({error:"Only the Creation business administrator or Group Owner can adjust stock."},{status:403});
 if(!process.env.DATABASE_URL)return NextResponse.json({error:"Database is not configured."},{status:500});
 try{
  const {id}=await params,body=await request.json(),stocks=Array.isArray(body.variantStocks)?body.variantStocks:[];
  if(!stocks.length||stocks.some((v:any)=>!v.id||!Number.isSafeInteger(Number(v.stock))||Number(v.stock)<0))return NextResponse.json({error:"Enter a valid non-negative whole-number stock quantity for every option."},{status:400});
  const sql=neon(process.env.DATABASE_URL);
  const product=await sql`SELECT "id" FROM public."Product" WHERE "id"=${id} AND "businessId"=${access.business.id} AND "isActive"=true LIMIT 1`;
  if(!product.length)return NextResponse.json({error:"Product not found."},{status:404});
  const existing=await sql`SELECT "id" FROM public."ProductVariant" WHERE "productId"=${id} AND "isActive"=true`;
  const ids=new Set(existing.map((r:any)=>String(r.id)));
  if(stocks.length!==ids.size||stocks.some((v:any)=>!ids.has(String(v.id)))||new Set(stocks.map((v:any)=>String(v.id))).size!==stocks.length)return NextResponse.json({error:"Product options changed. Refresh and try again."},{status:409});
  for(const item of stocks){
   const quantity=Number(item.stock);
   const rows=await sql`WITH current_variant AS (
    SELECT v."id",v."stock" AS "oldStock",( ${quantity}-v."stock")::integer AS "delta"
    FROM public."ProductVariant" v JOIN public."Product" p ON p."id"=v."productId"
    WHERE v."id"=${String(item.id)} AND v."productId"=${id} AND p."businessId"=${access.business.id} AND v."isActive"=true
    AND p."stock"+(${quantity}-v."stock") >= (SELECT COALESCE(SUM(r."quantity"),0) FROM public."InventoryReservation" r WHERE r."productId"=p."id" AND r."status"='ACTIVE')
    FOR UPDATE OF v,p
   ), changed_variant AS (
    UPDATE public."ProductVariant" v SET "stock"=${quantity},"updatedAt"=NOW() FROM current_variant cv WHERE v."id"=cv."id" RETURNING v."id","productId"
   ), changed_product AS (
    UPDATE public."Product" p SET "stock"=p."stock"+(${quantity}-(SELECT cv."oldStock" FROM current_variant cv)),"updatedAt"=NOW()
    FROM changed_variant cv WHERE p."id"=cv."productId" AND p."businessId"=${access.business.id} RETURNING p."id"
   ), logged AS (
    INSERT INTO public."InventoryMovement" ("id","businessId","productId","productVariantId","movementType","quantityDelta","reference","notes","occurredAt","createdAt")
    SELECT ${crypto.randomUUID()},${access.business.id},${id},cv."id",CASE WHEN current_variant."delta">=0 THEN 'ADJUSTMENT_INCREASE'::"InventoryMovementType" ELSE 'ADJUSTMENT_DECREASE'::"InventoryMovementType" END,current_variant."delta",'Creation stock adjustment','Stock adjusted by an authorised Creation administrator.',NOW(),NOW()
    FROM changed_variant cv CROSS JOIN current_variant JOIN changed_product cp ON cp."id"=cv."productId" WHERE current_variant."delta"<>0 RETURNING "id"
   ) SELECT cv."id" FROM changed_variant cv`;
   if(!rows.length)return NextResponse.json({error:"Stock could not be changed because available stock is reserved or the record changed. Refresh and try again."},{status:409});
  }
  return NextResponse.json({ok:true});
 }catch(error){console.error("Creation stock update failed",error);return NextResponse.json({error:"Unable to update stock."},{status:500});}
}
