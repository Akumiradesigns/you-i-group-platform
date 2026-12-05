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

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await authorised())) return NextResponse.json({ error: "Not authorised" }, { status: 401 });
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) return NextResponse.json({ error: "Database is not configured" }, { status: 500 });

  try {
    const { id } = await params;
    const body = await request.json();
    const images = Array.isArray(body.images) ? body.images.map((v: unknown) => String(v)).filter(Boolean) : [];
    if (images.length < 1 || images.length > 4 || images.some((url: string) => !/^https:\/\//i.test(url))) {
      return NextResponse.json({ error: "Add between 1 and 4 valid product image URLs." }, { status: 400 });
    }

    const sql = neon(databaseUrl);
    const businessRows = await sql`SELECT "id" FROM public."Business" WHERE "slug" = 'creation' LIMIT 1`;
    if (!businessRows.length) return NextResponse.json({ error: "You & I Creation business record was not found." }, { status: 500 });
    const businessId = String(businessRows[0].id);
    const productRows = await sql`SELECT "id", "name" FROM public."Product" WHERE "id" = ${id} AND "businessId" = ${businessId} AND "isActive" = true LIMIT 1`;
    if (!productRows.length) return NextResponse.json({ error: "Active product not found." }, { status: 404 });

    await sql`DELETE FROM public."ProductImage" WHERE "productId" = ${id}`;
    for (let i = 0; i < images.length; i++) {
      await sql`INSERT INTO public."ProductImage" ("id", "productId", "url", "altText", "sortOrder") VALUES (${crypto.randomUUID()}, ${id}, ${images[i]}, ${String(productRows[0].name)}, ${i})`;
    }
    return NextResponse.json({ ok: true, productId: id, imageCount: images.length });
  } catch (error) {
    console.error("Product image update failed", error);
    return NextResponse.json({ error: "Could not update product pictures. The existing product details were not changed." }, { status: 500 });
  }
}


export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await authorised())) return NextResponse.json({ error: "Not authorised" }, { status: 401 });
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) return NextResponse.json({ error: "Database is not configured" }, { status: 500 });

  try {
    const { id } = await params;
    const sql = neon(databaseUrl);
    const businessRows = await sql`SELECT "id" FROM public."Business" WHERE "slug" = 'creation' LIMIT 1`;
    if (!businessRows.length) return NextResponse.json({ error: "You & I Creation business record was not found." }, { status: 500 });
    const businessId = String(businessRows[0].id);
    const productRows = await sql`SELECT "id", "isActive" FROM public."Product" WHERE "id" = ${id} AND "businessId" = ${businessId} LIMIT 1`;
    if (!productRows.length) return NextResponse.json({ error: "Product not found in You & I Creation." }, { status: 404 });
    if (productRows[0].isActive) return NextResponse.json({ error: "Only draft products can be deleted here. Published products must first be unpublished." }, { status: 409 });

    await sql`DELETE FROM public."Product" WHERE "id" = ${id} AND "businessId" = ${businessId} AND "isActive" = false`;
    return NextResponse.json({ ok: true, deletedProductId: id });
  } catch (error) {
    console.error("Creation draft product deletion failed", error);
    return NextResponse.json({ error: "Could not delete this draft product. No product pictures were intentionally changed." }, { status: 500 });
  }
}
