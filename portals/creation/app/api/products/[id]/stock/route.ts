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
    const variantStocks = Array.isArray(body.variantStocks) ? body.variantStocks : [];
    if (!variantStocks.length || variantStocks.some((v: any) => !v.id || !Number.isSafeInteger(Number(v.stock)) || Number(v.stock) < 0)) {
      return NextResponse.json({ error: "Enter a valid non-negative whole-number stock quantity for every option." }, { status: 400 });
    }

    const sql = neon(databaseUrl);
    const businessRows = await sql`SELECT "id" FROM public."Business" WHERE "slug" = 'creation' LIMIT 1`;
    if (!businessRows.length) return NextResponse.json({ error: "You & I Creation business record was not found." }, { status: 500 });
    const businessId = String(businessRows[0].id);
    const productRows = await sql`SELECT "id" FROM public."Product" WHERE "id" = ${id} AND "businessId" = ${businessId} AND "isActive" = true LIMIT 1`;
    if (!productRows.length) return NextResponse.json({ error: "Product not found." }, { status: 404 });

    const existingRows = await sql`SELECT "id" FROM public."ProductVariant" WHERE "productId" = ${id} AND "isActive" = true`;
    const existingIds = new Set(existingRows.map((row: any) => String(row.id)));
    if (variantStocks.length !== existingIds.size || variantStocks.some((v: any) => !existingIds.has(String(v.id))) || new Set(variantStocks.map((v: any) => String(v.id))).size !== variantStocks.length) {
      return NextResponse.json({ error: "The product options have changed. Refresh and try again." }, { status: 409 });
    }

    let totalStock = 0;
    for (const variant of variantStocks) {
      const quantity = Number(variant.stock);
      totalStock += quantity;
      await sql`UPDATE public."ProductVariant" SET "stock" = ${quantity}, "updatedAt" = NOW() WHERE "id" = ${String(variant.id)} AND "productId" = ${id}`;
    }
    await sql`UPDATE public."Product" SET "stock" = ${totalStock}, "updatedAt" = NOW() WHERE "id" = ${id} AND "businessId" = ${businessId}`;
    return NextResponse.json({ ok: true, stock: totalStock });
  } catch (error) {
    console.error("Product stock update failed", error);
    return NextResponse.json({ error: "Could not update stock. Please refresh and try again." }, { status: 500 });
  }
}
