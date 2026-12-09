import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { getBusinessForSlug } from "@/lib/auth/business-access";
import { sendCustomerEmail } from "@/lib/notifications/customer-email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const services = ["interior-design","interior-decoration","space-planning","renovation","3d-visualisation"];
const clean = (v: unknown, max=240) => typeof v === "string" ? v.trim().slice(0,max) : "";

async function context() {
  const access = await getBusinessForSlug("creation");
  if (!access.ok) return { error: NextResponse.json({error:access.error},{status:access.status}) };
  if (!process.env.DATABASE_URL) return { error: NextResponse.json({error:"Database is not configured."},{status:500}) };
  const sql = neon(process.env.DATABASE_URL);
  await sql`CREATE TABLE IF NOT EXISTS public."CreationProject" (
    "id" TEXT PRIMARY KEY,
    "businessId" TEXT NOT NULL REFERENCES public."Business"("id") ON DELETE CASCADE,
    "title" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "description" TEXT,
    "location" TEXT,
    "isPublic" BOOLEAN NOT NULL DEFAULT FALSE,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await sql`ALTER TABLE public."CreationProject" ADD COLUMN IF NOT EXISTS "customerEmail" TEXT`;
  await sql`CREATE INDEX IF NOT EXISTS "CreationProject_business_created_idx" ON public."CreationProject" ("businessId","createdAt" DESC)`;
  return { sql, business:access.business, role:access.business.role, isGroupAdmin:access.access.isGroupAdmin };
}

export async function GET() {
  try {
    const ctx=await context(); if ("error" in ctx) return ctx.error;
    const rows=await ctx.sql`SELECT p."id",p."title",p."serviceId",p."description",p."location",p."customerEmail",p."isPublic",p."createdAt",
      COALESCE(json_agg(json_build_object('id',a."id",'fileName',a."fileName",'contentType',a."contentType",'category',a."category",'isPublic',a."isPublic",'createdAt',a."createdAt")) FILTER (WHERE a."id" IS NOT NULL),'[]'::json) AS "media"
      FROM public."CreationProject" p LEFT JOIN public."BusinessAttachment" a
      ON a."businessId"=p."businessId" AND a."relatedEntityType"='CreationProject' AND a."relatedEntityId"=p."id"
      WHERE p."businessId"=${ctx.business.id}
      GROUP BY p."id" ORDER BY p."createdAt" DESC`;
    return NextResponse.json({projects:rows});
  } catch(e) { console.error("Creation projects list failed",e); return NextResponse.json({error:"Unable to load projects."},{status:500}); }
}

export async function POST(request:Request) {
  try {
    const ctx=await context(); if ("error" in ctx) return ctx.error;
    if (ctx.role==="STAFF" && !ctx.isGroupAdmin) return NextResponse.json({error:"Creation administrator access is required."},{status:403});
    const body=await request.json();
    const title=clean(body.title,160), serviceId=clean(body.serviceId,60), description=clean(body.description,1200), location=clean(body.location,160), customerEmail=clean(body.customerEmail,254).toLowerCase();
    if(customerEmail && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(customerEmail)) return NextResponse.json({error:"Enter a valid customer email address."},{status:400});
    if (!title || !services.includes(serviceId)) return NextResponse.json({error:"Enter a project title and choose its service."},{status:400});
    const id=randomUUID();
    const rows=await ctx.sql`INSERT INTO public."CreationProject" ("id","businessId","title","serviceId","description","location","customerEmail","createdAt","updatedAt")
      VALUES (${id},${ctx.business.id},${title},${serviceId},${description||null},${location||null},${customerEmail||null},NOW(),NOW())
      RETURNING "id","title","serviceId","description","location","customerEmail","isPublic","createdAt"`;
    if(customerEmail) await sendCustomerEmail({to:customerEmail,subject:"You & I Creation — project received",heading:"Your design project has been recorded",message:`Hello, You & I Creation has recorded your project and our team will follow up with you regarding the next steps.`,details:[`Project: ${title}`,`Service: ${serviceId.replaceAll("-"," ")}`,...(location?[`Location: ${location}`]:[])]});
    return NextResponse.json({project:rows[0]},{status:201});
  } catch(e) { console.error("Creation project create failed",e); return NextResponse.json({error:"Unable to create project."},{status:500}); }
}

export async function PATCH(request:Request) {
  try {
    const ctx=await context(); if ("error" in ctx) return ctx.error;
    if (ctx.role==="STAFF" && !ctx.isGroupAdmin) return NextResponse.json({error:"Creation administrator access is required."},{status:403});
    const body=await request.json(), id=clean(body.id,100);
    if (!id) return NextResponse.json({error:"Project ID is required."},{status:400});
    const rows=await ctx.sql`UPDATE public."CreationProject" SET
      "title"=COALESCE(NULLIF(${clean(body.title,160)},''),"title"),
      "description"=COALESCE(${body.description===undefined?null:clean(body.description,1200)||null},"description"),
      "location"=COALESCE(${body.location===undefined?null:clean(body.location,160)||null},"location"),
      "customerEmail"=CASE WHEN ${body.customerEmail!==undefined} THEN ${clean(body.customerEmail,254).toLowerCase()||null} ELSE "customerEmail" END,
      "isPublic"=CASE WHEN ${typeof body.isPublic==="boolean"} THEN ${body.isPublic===true} ELSE "isPublic" END,
      "updatedAt"=NOW()
      WHERE "id"=${id} AND "businessId"=${ctx.business.id}
      RETURNING "id","title","serviceId","description","location","customerEmail","isPublic"`;
    if (!rows.length) return NextResponse.json({error:"Project not found."},{status:404});
    if (typeof body.isPublic === "boolean") {
      await ctx.sql`UPDATE public."BusinessAttachment" SET "isPublic"=${body.isPublic}, "updatedAt"=NOW()
        WHERE "businessId"=${ctx.business.id} AND "relatedEntityType"='CreationProject' AND "relatedEntityId"=${id}
          AND "category" IN ('image','video')`;
    }
    return NextResponse.json({project:rows[0]});
  } catch(e) { console.error("Creation project update failed",e); return NextResponse.json({error:"Unable to update project."},{status:500}); }
}
