import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { getBusinessForSlug } from "@/lib/auth/business-access";

export const runtime = "nodejs";

const movementTypes = [
  "OPENING_BALANCE", "RESTOCK", "SALE", "ADJUSTMENT_INCREASE",
  "ADJUSTMENT_DECREASE", "DAMAGE", "RETURN", "MISSING", "JOB_USAGE",
  "TRANSFER_IN", "TRANSFER_OUT",
] as const;
type MovementType = typeof movementTypes[number];
const increaseTypes = new Set<MovementType>(["OPENING_BALANCE", "RESTOCK", "ADJUSTMENT_INCREASE", "RETURN", "TRANSFER_IN"]);
const decreaseTypes = new Set<MovementType>(["SALE", "ADJUSTMENT_DECREASE", "DAMAGE", "MISSING", "JOB_USAGE", "TRANSFER_OUT"]);
const str = (value: unknown) => typeof value === "string" ? value.trim() : "";

async function resolveBusiness(request: Request) {
  const url = new URL(request.url);
  const slug = str(url.searchParams.get("business"));
  if (!slug) return { response: NextResponse.json({ error: "Choose a business workspace." }, { status: 400 }) };
  const access = await getBusinessForSlug(slug);
  if (!access.ok) return { response: NextResponse.json({ error: access.error }, { status: access.status }) };
  if (!process.env.DATABASE_URL) return { response: NextResponse.json({ error: "Database is not configured." }, { status: 500 }) };
  return { business: access.business, sql: neon(process.env.DATABASE_URL) };
}

export async function GET(request: Request) {
  try {
    const ctx = await resolveBusiness(request);
    if ("response" in ctx) return ctx.response;
    const [rows, products, variants] = await Promise.all([
      ctx.sql`
        SELECT m."id", m."productId", m."productVariantId", m."movementType",
          m."quantityDelta", m."reference", m."notes", m."occurredAt", m."serviceRequestId",
          sr."reference" AS "serviceRequestReference", p."name" AS "productName", p."sku" AS "productSku",
          v."sku" AS "variantSku", v."size" AS "variantSize", v."color" AS "variantColor"
        FROM public."InventoryMovement" m
        INNER JOIN public."Product" p ON p."id" = m."productId" AND p."businessId" = ${ctx.business.id}
        LEFT JOIN public."ProductVariant" v ON v."id" = m."productVariantId"
        LEFT JOIN public."ServiceRequest" sr ON sr."id" = m."serviceRequestId" AND sr."businessId" = m."businessId"
        WHERE m."businessId" = ${ctx.business.id}
        ORDER BY m."occurredAt" DESC, m."createdAt" DESC
        LIMIT 250
      `,
      ctx.sql`SELECT "id", "sku", "name", "stock", "isActive" FROM public."Product" WHERE "businessId" = ${ctx.business.id} AND "isActive" = true ORDER BY "name"`,
      ctx.sql`SELECT v."id", v."productId", v."sku", v."size", v."color", v."stock" FROM public."ProductVariant" v INNER JOIN public."Product" p ON p."id" = v."productId" WHERE p."businessId" = ${ctx.business.id} AND p."isActive" = true AND v."isActive" = true ORDER BY v."createdAt"`
    ]);
    return NextResponse.json({ movements: rows, products, variants });
  } catch (error) {
    console.error("Inventory history load failed", error);
    return NextResponse.json({ error: "Unable to load stock history." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await resolveBusiness(request);
    if ("response" in ctx) return ctx.response;
    if (ctx.business.role === "STAFF") {
      return NextResponse.json({ error: "Only business administrators can change stock." }, { status: 403 });
    }

    const body = await request.json() as Record<string, unknown>;
    const productId = str(body.productId);
    const variantId = str(body.productVariantId) || null;
    const movementType = str(body.movementType) as MovementType;
    const quantity = Number(body.quantity);
    const reference = str(body.reference) || null;
    const notes = str(body.notes) || null;
    let serviceRequestId: string | null = null;

    if (!productId) return NextResponse.json({ error: "Select a product." }, { status: 400 });
    if (!movementTypes.includes(movementType)) return NextResponse.json({ error: "Choose a valid stock movement type." }, { status: 400 });
    if (!Number.isSafeInteger(quantity) || quantity <= 0) return NextResponse.json({ error: "Quantity must be a positive whole number." }, { status: 400 });
    if (reference && reference.length > 120) return NextResponse.json({ error: "Reference must be 120 characters or fewer." }, { status: 400 });
    if (notes && notes.length > 4000) return NextResponse.json({ error: "Notes must be 4,000 characters or fewer." }, { status: 400 });

    if (movementType === "JOB_USAGE") {
      if (!reference) return NextResponse.json({ error: "Enter the service request reference for this job usage." }, { status: 400 });
      const jobs = await ctx.sql`
        SELECT "id" FROM public."ServiceRequest"
        WHERE "businessId" = ${ctx.business.id} AND "reference" = ${reference}
          AND "status" <> 'CANCELLED'::"ServiceRequestStatus"
        LIMIT 1
      `;
      if (!jobs.length) return NextResponse.json({ error: "That service request was not found in this business or has been cancelled." }, { status: 404 });
      serviceRequestId = String(jobs[0].id);
    }

    const delta = increaseTypes.has(movementType) ? quantity : decreaseTypes.has(movementType) ? -quantity : 0;
    if (!delta) return NextResponse.json({ error: "Unsupported stock movement." }, { status: 400 });
    const id = randomUUID();
    const occurredAt = body.occurredAt ? new Date(String(body.occurredAt)) : new Date();
    if (Number.isNaN(occurredAt.getTime())) return NextResponse.json({ error: "Enter a valid movement date." }, { status: 400 });

    if (variantId) {
      const rows = await ctx.sql`
        WITH locked_product AS (
          SELECT p."id", p."stock"
          FROM public."Product" p
          WHERE p."id" = ${productId}
            AND p."businessId" = ${ctx.business.id}
            AND p."stock" + ${delta} >= (
              SELECT COALESCE(SUM(r."quantity"),0)
              FROM public."InventoryReservation" r
              WHERE r."productId"=p."id" AND r."status"='ACTIVE'
            )
          FOR UPDATE
        ),
        locked_variant AS (
          SELECT v."id", v."productId", v."stock"
          FROM public."ProductVariant" v
          INNER JOIN locked_product p ON p."id"=v."productId"
          WHERE v."id"=${variantId} AND v."productId"=${productId} AND v."isActive"=true
            AND v."stock" + ${delta} >= (
              SELECT COALESCE(SUM(r."quantity"),0)
              FROM public."InventoryReservation" r
              WHERE r."productVariantId"=v."id" AND r."status"='ACTIVE'
            )
          FOR UPDATE OF v
        ),
        changed_variant AS (
          UPDATE public."ProductVariant" v
          SET "stock"=v."stock"+${delta},"updatedAt"=NOW()
          FROM locked_variant lv
          WHERE v."id"=lv."id"
          RETURNING v."id",v."productId"
        ),
        changed_product AS (
          UPDATE public."Product" p
          SET "stock"=p."stock"+${delta},"updatedAt"=NOW()
          FROM locked_product lp INNER JOIN changed_variant cv ON cv."productId"=lp."id"
          WHERE p."id"=lp."id" AND p."businessId"=${ctx.business.id}
          RETURNING p."id"
        ),
        inserted AS (
          INSERT INTO public."InventoryMovement"
            ("id","businessId","productId","productVariantId","serviceRequestId","movementType","quantityDelta","reference","notes","occurredAt","createdAt")
          SELECT ${id},${ctx.business.id},${productId},cv."id",${serviceRequestId},
            ${movementType}::"InventoryMovementType",${delta},${reference},${notes},${occurredAt},NOW()
          FROM changed_variant cv INNER JOIN changed_product cp ON cp."id"=cv."productId"
          RETURNING "id","productId","productVariantId","movementType","quantityDelta","reference","notes","occurredAt"
        )
        SELECT * FROM inserted
      `;
      if (!rows.length) return NextResponse.json({ error: "The product size was not found, is inactive, or the change would reduce stock below quantities already reserved for customers." }, { status: 409 });
      return NextResponse.json({ movement: rows[0] }, { status: 201 });
    }

    const rows = await ctx.sql`
      WITH changed_product AS (
        UPDATE public."Product" p
        SET "stock" = p."stock" + ${delta}, "updatedAt" = NOW()
        WHERE p."id" = ${productId}
          AND p."businessId" = ${ctx.business.id}
          AND p."stock" + ${delta} >= (SELECT COALESCE(SUM(r."quantity"),0) FROM public."InventoryReservation" r WHERE r."productId"=p."id" AND r."status"='ACTIVE')
        RETURNING "id"
      ),
      inserted AS (
        INSERT INTO public."InventoryMovement"
          ("id", "businessId", "productId", "productVariantId", "serviceRequestId", "movementType", "quantityDelta", "reference", "notes", "occurredAt", "createdAt")
        SELECT ${id}, ${ctx.business.id}, cp."id", NULL, ${serviceRequestId}, ${movementType}::"InventoryMovementType", ${delta}, ${reference}, ${notes}, ${occurredAt}, NOW()
        FROM changed_product cp
        RETURNING "id", "productId", "productVariantId", "movementType", "quantityDelta", "reference", "notes", "occurredAt"
      )
      SELECT * FROM inserted
    `;
    if (!rows.length) return NextResponse.json({ error: "The product was not found or the change would reduce stock below quantities already reserved for customers." }, { status: 409 });
    return NextResponse.json({ movement: rows[0] }, { status: 201 });
  } catch (error) {
    console.error("Inventory movement save failed", error);
    return NextResponse.json({ error: "Unable to record this stock movement." }, { status: 500 });
  }
}
