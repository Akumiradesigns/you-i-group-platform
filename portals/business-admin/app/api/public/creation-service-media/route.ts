import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const allowed = ["interior-design", "interior-decoration", "space-planning", "renovation", "3d-visualisation"];

export async function GET(request: Request) {
  try {
    if (!process.env.DATABASE_URL) return NextResponse.json({ media: [] }, { status: 503 });
    const serviceId = new URL(request.url).searchParams.get("service") || "";
    if (!allowed.includes(serviceId)) return NextResponse.json({ error: "Unknown Creation service." }, { status: 400 });
    const sql = neon(process.env.DATABASE_URL);
    await sql`ALTER TABLE public."BusinessAttachment" ADD COLUMN IF NOT EXISTS "isPublic" BOOLEAN NOT NULL DEFAULT FALSE`;
    const rows = await sql`
      SELECT a."id",a."fileName",a."contentType",a."createdAt"
      FROM public."BusinessAttachment" a
      INNER JOIN public."Business" b ON b."id"=a."businessId"
      WHERE b."slug"='creation' AND b."isActive"=true
        AND a."relatedEntityType"='CreationService' AND a."relatedEntityId"=${serviceId}
        AND a."isPublic"=true AND a."category" IN ('image','video')
        AND (a."contentType" LIKE 'image/%' OR a."contentType" LIKE 'video/%')
      ORDER BY a."createdAt" DESC LIMIT 100
    `;
    return NextResponse.json({ media: rows.map((row:any) => ({ ...row, url: "/api/public/creation-service-media/" + row.id })) }, {
      headers: { "Cache-Control": "public, max-age=60, s-maxage=300" }
    });
  } catch (error) {
    console.error("Public Creation service media list failed", error);
    return NextResponse.json({ error: "Unable to load service media." }, { status: 500 });
  }
}
