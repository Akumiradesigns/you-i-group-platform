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
