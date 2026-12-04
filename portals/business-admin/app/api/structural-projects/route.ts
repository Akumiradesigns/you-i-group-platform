import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getBusinessForSlug } from "@/lib/auth/business-access";

export const dynamic = "force-dynamic";

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

async function context() {
  const result = await getBusinessForSlug("structural");
  if (!result.ok) return { error: NextResponse.json({ error: result.error }, { status: result.status }) };
  if (result.business.role === "STAFF") return { error: NextResponse.json({ error: "You do not have permission to manage Structural project records." }, { status: 403 }) };
  if (!process.env.DATABASE_URL) return { error: NextResponse.json({ error: "The administration database is not configured." }, { status: 500 }) };
  return { business: result.business, email: result.access.email, sql: neon(process.env.DATABASE_URL) };
}

export async function GET() {
  try {
    const ctx = await context();
    if ("error" in ctx) return ctx.error;
    const projects = await ctx.sql`
      SELECT sr."id", sr."reference", sr."serviceName", sr."description", sr."status",
             sr."customerName", sr."customerPhone", sr."customerAddress", sr."createdAt",
             COALESCE((
               SELECT jsonb_agg(jsonb_build_object(
                 'id', pu."id", 'title', pu."title", 'details', pu."details",
                 'visibleToCustomer', pu."visibleToCustomer", 'createdAt', pu."createdAt"
               ) ORDER BY pu."createdAt" DESC)
               FROM public."ProjectUpdate" pu WHERE pu."serviceRequestId"=sr."id"
             ), '[]'::jsonb) AS updates
      FROM public."ServiceRequest" sr
      WHERE sr."businessId"=${ctx.business.id}
      ORDER BY sr."createdAt" DESC
      LIMIT 250
    `;
    return NextResponse.json({ projects }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Structural projects GET failed", error);
    return NextResponse.json({ error: "Unable to load Structural projects." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const ctx = await context();
    if ("error" in ctx) return ctx.error;
    const body = await request.json();
    const serviceRequestId = clean(body.serviceRequestId, 120);
    const title = clean(body.title, 160);
    const details = clean(body.details, 5000);
    const visibleToCustomer = body.visibleToCustomer === true;
    if (!serviceRequestId || !title || !details) {
      return NextResponse.json({ error: "Choose a project and enter an update title and details." }, { status: 400 });
    }
    const id = randomUUID();
    const auditId = randomUUID();
    const rows = await ctx.sql`
      WITH project AS (
        SELECT "id" FROM public."ServiceRequest"
        WHERE "id"=${serviceRequestId} AND "businessId"=${ctx.business.id}
        FOR UPDATE
      ), saved AS (
        INSERT INTO public."ProjectUpdate"
          ("id","serviceRequestId","title","details","visibleToCustomer","createdAt")
        SELECT ${id}, project."id", ${title}, ${details}, ${visibleToCustomer}, NOW()
        FROM project
        RETURNING "id","serviceRequestId","title","details","visibleToCustomer","createdAt"
      ), audited AS (
        INSERT INTO public."AuditLog"
          ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
        SELECT ${auditId}, ${ctx.business.id}, NULL, 'STRUCTURAL_PROJECT_UPDATE_CREATED',
          'ProjectUpdate', saved."id",
          jsonb_build_object('reference', sr."reference", 'visibleToCustomer', saved."visibleToCustomer", 'createdBy', ${ctx.email}),
          NOW()
        FROM saved JOIN public."ServiceRequest" sr ON sr."id"=saved."serviceRequestId"
        RETURNING "id"
      )
      SELECT saved.* FROM saved INNER JOIN audited ON TRUE
    `;
    if (!rows.length) return NextResponse.json({ error: "Project not found in Structural." }, { status: 404 });
    return NextResponse.json({ update: rows[0] }, { status: 201 });
  } catch (error) {
    console.error("Structural project update failed", error);
    return NextResponse.json({ error: "Unable to save the project update." }, { status: 500 });
  }
}
