import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getBusinessForSlug } from "@/lib/auth/business-access";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await getBusinessForSlug("creation");
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  if (access.business.role === "STAFF") return NextResponse.json({ error: "Only the Creation business administrator or Group Owner can delete products." }, { status: 403 });
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: "Database is not configured." }, { status: 500 });
  try {
    const { id } = await params;
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      WITH removed AS (
        UPDATE public."Product"
        SET "isActive"=false, "updatedAt"=NOW()
        WHERE "id"=${id} AND "businessId"=${access.business.id} AND "isActive"=true
        RETURNING "id","name","sku"
      ), audited AS (
        INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
        SELECT ${crypto.randomUUID()},${access.business.id},NULL,'PRODUCT_REMOVED_FROM_CATALOGUE','Product',removed."id",
          jsonb_build_object('name',removed."name",'sku',removed."sku",'retainedHistoricalRecords',true),NOW()
        FROM removed RETURNING "id"
      )
      SELECT removed."id" FROM removed INNER JOIN audited ON TRUE
    `;
    if (!rows.length) return NextResponse.json({ error: "Product not found in this business, or it has already been removed." }, { status: 404 });
    return NextResponse.json({ ok: true, retainedHistoricalRecords: true });
  } catch (error) {
    console.error("Creation product removal failed", error);
    return NextResponse.json({ error: "Unable to remove this product from the catalogue." }, { status: 500 });
  }
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const access = await getBusinessForSlug("creation");
  if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });
  if (access.business.role === "STAFF") return NextResponse.json({ error: "Only the Creation business administrator or Group Owner can edit products." }, { status: 403 });
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: "Database is not configured." }, { status: 500 });
  try {
    const { id } = await params;
    const body = await request.json();
    const name = String(body.name || "").trim().slice(0,180);
    const description = String(body.description || "").trim().slice(0,5000);
    const sku = String(body.sku || "").trim().slice(0,80);
    const categoryName = String(body.category || "").trim().slice(0,100);\n    const isActive = body.isActive === undefined ? true : body.isActive === true;
    const variants = Array.isArray(body.variants) ? body.variants : [];
    if (!name || !description || !sku || !categoryName || !variants.length || variants.length>100) return NextResponse.json({ error: "Enter a product name, description, SKU, category and at least one option." }, { status: 400 });
    const valid = variants.map((v:any)=>({id:String(v.id||""),size:String(v.size||"").trim().slice(0,80)||null,color:String(v.color||"").trim().slice(0,80)||null,price:Math.round(Number(v.price)*100),stock:Number(v.stock)}));
    if (valid.some((v:any)=>!Number.isSafeInteger(v.price)||v.price<1||!Number.isSafeInteger(v.stock)||v.stock<0)) return NextResponse.json({ error: "Each option needs a valid price and non-negative whole-number stock." }, { status: 400 });
    const sql = neon(process.env.DATABASE_URL);
    const categoryRows = await sql`SELECT "id" FROM public."Category" WHERE "businessId"=${access.business.id} AND "name"=${categoryName} LIMIT 1`;
    if (!categoryRows.length) return NextResponse.json({ error: "Select one of the existing You & I Creation categories." }, { status: 400 });
    const owned = await sql`SELECT "id" FROM public."Product" WHERE "id"=${id} AND "businessId"=${access.business.id} LIMIT 1`;
    if (!owned.length) return NextResponse.json({ error: "Product not found in this business." }, { status: 404 });
    const duplicate = await sql`SELECT "id" FROM public."Product" WHERE "businessId"=${access.business.id} AND "sku"=${sku} AND "id"<>${id} LIMIT 1`;
    if (duplicate.length) return NextResponse.json({ error: "That SKU is already used by another product." }, { status: 409 });
    const existing = await sql`SELECT "id","sku","stock" FROM public."ProductVariant" WHERE "productId"=${id} AND "isActive"=true`;
    const oldById = new Map(existing.map((v:any)=>[String(v.id),v]));
    if(valid.some((v:any)=>v.id && !oldById.has(v.id))) return NextResponse.json({error:"One of the selected options is invalid. Refresh and try again."},{status:400});
    await sql`UPDATE public."Product" SET "name"=${name},"description"=${description},"sku"=${sku},"categoryId"=${String(categoryRows[0].id)},"priceKobo"=${Math.min(...valid.map((v:any)=>v.price))},"stock"=${valid.reduce((n:number,v:any)=>n+v.stock,0)},"isActive"=${isActive},"updatedAt"=NOW() WHERE "id"=${id} AND "businessId"=${access.business.id}`;
    const keep:string[]=[];
    for(let i=0;i<valid.length;i++){
      const v=valid[i];
      if(v.id){
        keep.push(v.id);
        const old:any=oldById.get(v.id);
        await sql`UPDATE public."ProductVariant" SET "sku"=${sku+"-"+(i+1)},"size"=${v.size},"color"=${v.color},"priceKobo"=${v.price},"stock"=${v.stock},"updatedAt"=NOW() WHERE "id"=${v.id} AND "productId"=${id}`;
        const delta=v.stock-Number(old.stock);
        if(delta!==0) await sql`INSERT INTO public."InventoryMovement" ("id","businessId","productId","productVariantId","movementType","quantityDelta","reference","notes","occurredAt","createdAt") VALUES (${crypto.randomUUID()},${access.business.id},${id},${v.id},${delta>0?"ADJUSTMENT_INCREASE" : "ADJUSTMENT_DECREASE"}::"InventoryMovementType",${delta},'Product edit','Stock adjusted while editing product.',NOW(),NOW())`;
      } else {
        const variantId=crypto.randomUUID(); keep.push(variantId);
        await sql`INSERT INTO public."ProductVariant" ("id","productId","sku","size","color","priceKobo","stock","isActive","updatedAt") VALUES (${variantId},${id},${sku+"-"+(i+1)},${v.size},${v.color},${v.price},${v.stock},true,NOW())`;
        if(v.stock>0) await sql`INSERT INTO public."InventoryMovement" ("id","businessId","productId","productVariantId","movementType","quantityDelta","reference","notes","occurredAt","createdAt") VALUES (${crypto.randomUUID()},${access.business.id},${id},${variantId},'ADJUSTMENT_INCREASE'::"InventoryMovementType",${v.stock},'Product edit','New option stock recorded while editing product.',NOW(),NOW())`;
      }
    }
    for(const old of existing) if(!keep.includes(String(old.id))) await sql`UPDATE public."ProductVariant" SET "isActive"=false,"updatedAt"=NOW() WHERE "id"=${String(old.id)} AND "productId"=${id}`;
    await sql`INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt") VALUES (${crypto.randomUUID()},${access.business.id},NULL,'PRODUCT_UPDATED','Product',${id},${JSON.stringify({name,sku,variantCount:valid.length})}::jsonb,NOW())`;
    return NextResponse.json({ok:true});
  } catch(error) {
    console.error("Creation product update failed",error);
    return NextResponse.json({error:"Could not update the product. Check the SKU and option details."},{status:500});
  }
}
