import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { auth } from "@/lib/auth/server";

export const runtime = "nodejs";

async function authorised() {
  const { data: session } = await auth.getSession();
  const email = session?.user?.email?.toLowerCase() || "";
  const allowed = (process.env.CREATION_ADMIN_EMAILS || "").split(",").map(v => v.trim().toLowerCase());
  return !!email && allowed.includes(email);
}

export async function POST(request: Request) {
  if (!(await authorised())) return NextResponse.json({ error: "Not authorised" }, { status: 401 });
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) return NextResponse.json({ error: "Database is not configured" }, { status: 500 });

  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const description = String(body.description || "").trim();
    const sku = String(body.sku || "").trim();
    const categoryName = String(body.category || "").trim();
    const images = Array.isArray(body.images) ? body.images.map((v: unknown) => String(v)).filter(Boolean) : [];
    const variants = Array.isArray(body.variants) ? body.variants : [];
    if (!name || !description || !sku) return NextResponse.json({ error: "Product name, description and SKU are required." }, { status: 400 });
    if (images.length < 1 || images.length > 4) return NextResponse.json({ error: "Add between 1 and 4 product pictures." }, { status: 400 });
    if (!variants.length) return NextResponse.json({ error: "Add at least one size/colour/price variant." }, { status: 400 });

    const sql = neon(databaseUrl);
    const businessRows = await sql`SELECT "id" FROM public."Business" WHERE "slug" = 'creation' LIMIT 1`;
    if (!businessRows.length) return NextResponse.json({ error: "You & I Creation business record was not found." }, { status: 500 });
    const businessId = String(businessRows[0].id);
    let categoryId: string | null = null;
    if (categoryName) {
      const slug = categoryName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const rows = await sql`INSERT INTO public."Category" ("id", "businessId", "name", "slug") VALUES (${crypto.randomUUID()}, ${businessId}, ${categoryName}, ${slug}) ON CONFLICT ("businessId", "slug") DO UPDATE SET "name" = EXCLUDED."name" RETURNING "id"`;
      categoryId = String(rows[0].id);
    }
    const duplicateRows = await sql`SELECT p."id", p."isActive" FROM public."Product" p WHERE p."businessId" = ${businessId} AND (lower(trim(p."sku")) = lower(trim(${sku})) OR (lower(trim(p."name")) = lower(trim(${name})) AND p."categoryId" IS NOT DISTINCT FROM ${categoryId}::text)) LIMIT 1`;
    if (duplicateRows.length) return NextResponse.json({ error: "A product with this name already exists in this category. Use Change product pictures on the existing listing instead of adding it again.", existingProductId: String(duplicateRows[0].id), active: Boolean(duplicateRows[0].isActive) }, { status: 409 });
    const validVariants = variants.map((v: any) => ({
      size: String(v.size || "").trim() || null,
      color: String(v.color || "").trim() || null,
      price: Math.round(Number(v.price) * 100),
      stock: Math.max(0, Math.floor(Number(v.stock) || 0)),
    })).filter((v: any) => Number.isFinite(v.price) && v.price > 0);
    if (!validVariants.length) return NextResponse.json({ error: "Enter a valid price for at least one variant." }, { status: 400 });

    const productId = crypto.randomUUID();
    const basePrice = Math.min(...validVariants.map((v: any) => v.price));
    await sql`INSERT INTO public."Product" ("id", "businessId", "categoryId", "sku", "name", "description", "priceKobo", "stock", "isActive", "updatedAt") VALUES (${productId}, ${businessId}, ${categoryId}, ${sku}, ${name}, ${description}, ${basePrice}, ${validVariants.reduce((n: number, v: any) => n + v.stock, 0)}, true, NOW())`;
    for (let i = 0; i < images.length; i++) {
      await sql`INSERT INTO public."ProductImage" ("id", "productId", "url", "altText", "sortOrder") VALUES (${crypto.randomUUID()}, ${productId}, ${images[i]}, ${name}, ${i})`;
    }
    for (let i = 0; i < validVariants.length; i++) {
      const v = validVariants[i];
      await sql`INSERT INTO public."ProductVariant" ("id", "productId", "sku", "size", "color", "priceKobo", "stock", "isActive", "updatedAt") VALUES (${crypto.randomUUID()}, ${productId}, ${sku + "-" + (i + 1)}, ${v.size}, ${v.color}, ${v.price}, ${v.stock}, true, NOW())`;
    }
    return NextResponse.json({ ok: true, productId });
  } catch (error) {
    console.error("Product creation failed", error);
    return NextResponse.json({ error: "Could not save this product. Check that the SKU is unique and try again." }, { status: 500 });
  }
}
