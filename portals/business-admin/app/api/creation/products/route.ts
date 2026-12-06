import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getBusinessForSlug } from "@/lib/auth/business-access";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const access = await getBusinessForSlug("creation");
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: "Database is not configured." }, { status: 500 });
  try {
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`SELECT p."id",p."name",p."sku",p."description",p."priceKobo",p."stock",
      COALESCE((SELECT json_agg(json_build_object('id',v."id",'size',v."size",'color',v."color",'priceKobo',v."priceKobo",'stock',v."stock") ORDER BY v."createdAt") FROM public."ProductVariant" v WHERE v."productId"=p."id" AND v."isActive"=true),'[]'::json) AS variants,
      COALESCE((SELECT json_agg(json_build_object('id',a."id",'fileName',a."fileName",'contentType',a."contentType") ORDER BY a."createdAt") FROM public."BusinessAttachment" a WHERE a."businessId"=p."businessId" AND a."relatedEntityType"='Product' AND a."relatedEntityId"=p."id" AND a."category"='image'),'[]'::json) AS images
      FROM public."Product" p WHERE p."businessId"=${access.business.id} AND p."isActive"=true ORDER BY p."createdAt" DESC LIMIT 300`;
    const categories = await sql`SELECT "name" FROM public."Category" WHERE "businessId"=${access.business.id} ORDER BY "name"`;
    return NextResponse.json({ products: rows, categories: categories.map((r:any)=>String(r.name)) });
  } catch (error) {
    console.error("Creation catalogue load failed", error);
    return NextResponse.json({ error: "Unable to load the Creation product catalogue." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const access = await getBusinessForSlug("creation");
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  if (access.business.role === "STAFF") return NextResponse.json({ error: "Only the Creation business administrator or Group Owner can create products." }, { status: 403 });
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: "Database is not configured." }, { status: 500 });
  try {
    const body = await request.json();
    const name = String(body.name || "").trim().slice(0,180);
    const description = String(body.description || "").trim().slice(0,5000);
    const sku = String(body.sku || "").trim().slice(0,80);
    const categoryName = String(body.category || "").trim().slice(0,100);
    const isActive = body.isActive === undefined ? true : body.isActive === true;
    const variants = Array.isArray(body.variants) ? body.variants : [];
    if (!name || !description || !sku || !categoryName || !variants.length || variants.length>100) {
      return NextResponse.json({ error: "Enter a product name, description, SKU, category and at least one option." }, { status: 400 });
    }
    const valid: Array<{ size: string | null; color: string | null; price: number; stock: number }> = variants.map((v: any)=>({
      size:String(v.size||"").trim().slice(0,80)||null,
      color:String(v.color||"").trim().slice(0,80)||null,
      price:Math.round(Number(v.price)*100),
      stock:Number(v.stock)
    }));
    if (valid.some(v=>!Number.isSafeInteger(v.price)||v.price<1||!Number.isSafeInteger(v.stock)||v.stock<0)) {
      return NextResponse.json({ error: "Each option needs a valid price and non-negative whole-number stock." }, { status: 400 });
    }
    const sql = neon(process.env.DATABASE_URL);
    const categoryRows = await sql`SELECT "id" FROM public."Category" WHERE "businessId"=${access.business.id} AND "name"=${categoryName} LIMIT 1`;
    if (!categoryRows.length) return NextResponse.json({ error: "Select one of the existing You & I Creation categories." }, { status: 400 });
    const productId = crypto.randomUUID();
    const basePrice = Math.min(...valid.map(v=>v.price));
    const initialStock = valid.reduce((n,v)=>n+v.stock,0);
    const openingMovements = valid.map((v,i)=>({ variantId: crypto.randomUUID(), stock: v.stock, index: i+1 }));
    const rows = await sql`
      WITH new_product AS (
        INSERT INTO public."Product" ("id","businessId","categoryId","sku","name","description","priceKobo","stock","isActive","updatedAt")
        VALUES (${productId},${access.business.id},${String(categoryRows[0].id)},${sku},${name},${description},${basePrice},${initialStock},${isActive},NOW())
        RETURNING "id"
      ),
      option_data AS (
        SELECT * FROM jsonb_to_recordset(${JSON.stringify(valid.map((v,i)=>({...v,id:openingMovements[i].variantId,index:i+1})))}::jsonb)
        AS x("size" text,"color" text,"price" integer,"stock" integer,"id" text,"index" integer)
      ),
      new_variants AS (
        INSERT INTO public."ProductVariant" ("id","productId","sku","size","color","priceKobo","stock","isActive","updatedAt")
        SELECT o."id",p."id",${sku} || '-' || o."index",o."size",o."color",o."price",o."stock",true,NOW()
        FROM option_data o CROSS JOIN new_product p
        RETURNING "id","stock"
      ),
      opening_inventory AS (
        INSERT INTO public."InventoryMovement" ("id","businessId","productId","productVariantId","movementType","quantityDelta","reference","notes","occurredAt","createdAt")
        SELECT gen_random_uuid(),${access.business.id},${productId},v."id",'OPENING_BALANCE'::"InventoryMovementType",v."stock",'New Creation product','Initial stock recorded when product was created.',NOW(),NOW()
        FROM new_variants v WHERE v."stock">0
        RETURNING "id"
      )
      SELECT p."id" FROM new_product p
    `;
    if (!rows.length) throw new Error("The product creation transaction did not return a product.");
    return NextResponse.json({ ok:true, productId },{status:201});
  } catch(error: any) {
    console.error("Creation product save failed",error);
    if (error?.code === "23505" || /unique constraint|duplicate key/i.test(String(error?.message||""))) {
      return NextResponse.json({error:"That SKU / product code is already in use. Choose a different code."},{status:409});
    }
    return NextResponse.json({error:"The product was not saved. Please check the details and try again. No partial product or stock records were kept."},{status:500});
  }
}
