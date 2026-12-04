import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getBusinessForSlug } from "@/lib/auth/business-access";

export const dynamic = "force-dynamic";
const statuses = ["PLANNED","IN_PROGRESS","COMPLETED","ON_HOLD","CANCELLED"] as const;
function clean(value: unknown, max: number) { return typeof value === "string" ? value.trim().slice(0, max) : ""; }
function parseDate(value: unknown) {
  const raw = clean(value, 40);
  if (!raw) return null;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) throw new Error("Enter a valid milestone date.");
  return date;
}
async function context() {
  const access = await getBusinessForSlug("structural");
  if (!access.ok) return { error: NextResponse.json({ error: access.error }, { status: access.status }) };
  if (access.business.role === "STAFF") return { error: NextResponse.json({ error: "Only Structural administrators can manage milestones." }, { status: 403 }) };
  if (!process.env.DATABASE_URL) return { error: NextResponse.json({ error: "Database is not configured." }, { status: 500 }) };
  return { business: access.business, email: access.access.email, sql: neon(process.env.DATABASE_URL) };
}

export async function GET(request: NextRequest) {
  try {
    const ctx = await context();
    if ("error" in ctx) return ctx.error;
    const projectId = clean(request.nextUrl.searchParams.get("projectId"), 120);
    if (!projectId) return NextResponse.json({ error: "Project is required." }, { status: 400 });
    const project = await ctx.sql`SELECT "id" FROM public."ServiceRequest" WHERE "id"=${projectId} AND "businessId"=${ctx.business.id} LIMIT 1`;
    if (!project.length) return NextResponse.json({ error: "Project not found in Structural." }, { status: 404 });
    const milestones = await ctx.sql`
      SELECT "id","title","description","status","plannedStartAt","plannedEndAt","completedAt","sortOrder","createdAt","updatedAt"
      FROM public."ProjectMilestone" WHERE "serviceRequestId"=${projectId}
      ORDER BY "sortOrder" ASC,"plannedStartAt" ASC NULLS LAST,"createdAt" ASC
    `;
    return NextResponse.json({ milestones }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Structural milestones GET failed", error);
    return NextResponse.json({ error: "Unable to load project milestones." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const ctx = await context();
    if ("error" in ctx) return ctx.error;
    const body = await request.json();
    const projectId = clean(body.projectId, 120);
    const title = clean(body.title, 180);
    const description = clean(body.description, 5000) || null;
    const start = parseDate(body.plannedStartAt);
    const end = parseDate(body.plannedEndAt);
    if (!projectId || !title) return NextResponse.json({ error: "Choose a project and enter a milestone title." }, { status: 400 });
    if (start && end && end < start) return NextResponse.json({ error: "The planned end date cannot be before the start date." }, { status: 400 });
    const id = randomUUID(), auditId = randomUUID();
    const rows = await ctx.sql`
      WITH project AS (
        SELECT "id","reference" FROM public."ServiceRequest"
        WHERE "id"=${projectId} AND "businessId"=${ctx.business.id} FOR UPDATE
      ), saved AS (
        INSERT INTO public."ProjectMilestone"
          ("id","serviceRequestId","title","description","status","plannedStartAt","plannedEndAt","sortOrder","createdAt","updatedAt")
        SELECT ${id},project."id",${title},${description},'PLANNED',${start},${end},
          COALESCE((SELECT MAX("sortOrder")+1 FROM public."ProjectMilestone" WHERE "serviceRequestId"=project."id"),0),NOW(),NOW()
        FROM project
        RETURNING "id","serviceRequestId","title","description","status","plannedStartAt","plannedEndAt","completedAt","sortOrder","createdAt","updatedAt"
      ), audited AS (
        INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
        SELECT ${auditId},${ctx.business.id},NULL,'STRUCTURAL_MILESTONE_CREATED','ProjectMilestone',saved."id",
          jsonb_build_object('projectReference',project."reference",'title',saved."title",'createdBy',${ctx.email}),NOW()
        FROM saved JOIN project ON TRUE RETURNING "id"
      )
      SELECT saved.* FROM saved INNER JOIN audited ON TRUE
    `;
    if (!rows.length) return NextResponse.json({ error: "Project not found in Structural." }, { status: 404 });
    return NextResponse.json({ milestone: rows[0] }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message.includes("milestone date")) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Structural milestone create failed", error);
    return NextResponse.json({ error: "Unable to create milestone." }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const ctx = await context();
    if ("error" in ctx) return ctx.error;
    const body = await request.json();
    const milestoneId = clean(body.milestoneId, 120);
    const title = clean(body.title, 180);
    const description = clean(body.description, 5000) || null;
    const status = clean(body.status, 30);
    if (!milestoneId || !title || !statuses.includes(status as typeof statuses[number])) {
      return NextResponse.json({ error: "Enter a title and choose a valid milestone status." }, { status: 400 });
    }
    const start = parseDate(body.plannedStartAt);
    const end = parseDate(body.plannedEndAt);
    if (start && end && end < start) return NextResponse.json({ error: "The planned end date cannot be before the start date." }, { status: 400 });
    const auditId = randomUUID();
    const rows = await ctx.sql`
      WITH target AS (
        SELECT m."id",m."serviceRequestId",sr."reference"
        FROM public."ProjectMilestone" m
        JOIN public."ServiceRequest" sr ON sr."id"=m."serviceRequestId"
        WHERE m."id"=${milestoneId} AND sr."businessId"=${ctx.business.id}
        FOR UPDATE OF m
      ), saved AS (
        UPDATE public."ProjectMilestone" m
        SET "title"=${title},"description"=${description},"status"=${status},
            "plannedStartAt"=${start},"plannedEndAt"=${end},
            "completedAt"=CASE WHEN ${status}='COMPLETED' THEN COALESCE(m."completedAt",NOW()) ELSE NULL END,
            "updatedAt"=NOW()
        FROM target WHERE m."id"=target."id"
        RETURNING m."id",m."serviceRequestId",m."title",m."description",m."status",m."plannedStartAt",m."plannedEndAt",m."completedAt",m."sortOrder",m."createdAt",m."updatedAt"
      ), audited AS (
        INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
        SELECT ${auditId},${ctx.business.id},NULL,'STRUCTURAL_MILESTONE_UPDATED','ProjectMilestone',saved."id",
          jsonb_build_object('projectReference',target."reference",'title',saved."title",'status',saved."status",'updatedBy',${ctx.email}),NOW()
        FROM saved JOIN target ON target."id"=saved."id" RETURNING "id"
      )
      SELECT saved.* FROM saved INNER JOIN audited ON TRUE
    `;
    if (!rows.length) return NextResponse.json({ error: "Milestone not found in Structural." }, { status: 404 });
    return NextResponse.json({ milestone: rows[0] });
  } catch (error) {
    if (error instanceof Error && error.message.includes("milestone date")) return NextResponse.json({ error: error.message }, { status: 400 });
    console.error("Structural milestone update failed", error);
    return NextResponse.json({ error: "Unable to update milestone." }, { status: 500 });
  }
}
