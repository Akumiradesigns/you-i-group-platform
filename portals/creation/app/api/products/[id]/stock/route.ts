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
    const businessRows = await sql`SELECT "id" FROM public."Business" WHERE "slug" = 'creation' AND "isActive" = true LIMIT 1`;
    if (!businessRows.length) return NextResponse.json({ error: "You & I Creation is not configured in the shared database." }, { status: 409 });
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
      const movementId = crypto.randomUUID();
      const rows = await sql`
        WITH current_variant AS (
          SELECT v."id", v."stock" AS "oldStock", p."stock" AS "parentStock", ( ${quantity} - v."stock" )::integer AS "delta"
          FROM public."ProductVariant" v
          INNER JOIN public."Product" p ON p."id" = v."productId"
          WHERE v."id" = ${String(variant.id)} AND v."productId" = ${id}
            AND p."businessId" = ${businessId} AND v."isActive" = true
            AND p."stock" + (${quantity} - v."stock") >= (SELECT COALESCE(SUM(r."quantity"),0) FROM public."InventoryReservation" r WHERE r."productId"=p."id" AND r."status"='ACTIVE')
          FOR UPDATE OF v, p
        ),
        changed_variant AS (
          UPDATE public."ProductVariant" v
          SET "stock" = ${quantity}, "updatedAt" = NOW()
          FROM current_variant cv
          WHERE v."id" = cv."id"
          RETURNING v."id", v."productId"
        ),
        changed_product AS (
          UPDATE public."Product" p
          SET "stock" = p."stock" + ( ${quantity} - (SELECT cv."oldStock" FROM current_variant cv) ), "updatedAt" = NOW()
          FROM changed_variant cv
          WHERE p."id" = cv."productId" AND p."businessId" = ${businessId}
          RETURNING p."id"
        ),
        logged AS (
          INSERT INTO public."InventoryMovement"
            ("id","businessId","productId","productVariantId","movementType","quantityDelta","reference","notes","occurredAt","createdAt")
          SELECT ${movementId}, ${businessId}, ${id}, cv."id",
            CASE WHEN current_variant."delta" >= 0 THEN 'ADJUSTMENT_INCREASE'::"InventoryMovementType" ELSE 'ADJUSTMENT_DECREASE'::"InventoryMovementType" END,
            current_variant."delta", 'Legacy Creation stock editor',
            'Quantity changed through the existing product stock editor; logged automatically.',
            NOW(), NOW()
          FROM changed_variant cv CROSS JOIN current_variant
          INNER JOIN changed_product cp ON cp."id" = cv."productId"
          WHERE current_variant."delta" <> 0
          RETURNING "id"
        )
        SELECT cv."id" FROM changed_variant cv
      `;
      if (!rows.length) return NextResponse.json({ error: "A product option could not be updated. Refresh and try again." }, { status: 409 });
    }
    return NextResponse.json({ ok: true, stock: totalStock });
  } catch (error) {
    console.error("Product stock update failed", error);
    return NextResponse.json({ error: "Could not update stock. Please refresh and try again." }, { status: 500 });
  }
}
