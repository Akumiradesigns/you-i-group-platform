import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!process.env.DATABASE_URL) return NextResponse.json({ jobs: [] }, { status: 503 });
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      SELECT r."id", r."serviceName", r."createdAt",
        COALESCE(json_agg(json_build_object(
          'id', a."id", 'fileName', a."fileName", 'contentType', a."contentType"
        ) ORDER BY a."createdAt") FILTER (WHERE a."id" IS NOT NULL), '[]'::json) AS "media"
      FROM public."ServiceRequest" r
      INNER JOIN public."Business" b ON b."id"=r."businessId"
        AND b."slug"='sweep-feet' AND b."isActive"=true
      INNER JOIN public."BusinessAttachment" a ON a."businessId"=r."businessId"
        AND a."relatedEntityType"='ServiceRequest' AND a."relatedEntityId"=r."id"
        AND a."isPublic"=true AND a."category" IN ('image','video')
        AND (a."contentType" LIKE 'image/%' OR a."contentType" LIKE 'video/%')
      WHERE r."status"='COMPLETED'
      GROUP BY r."id"
      ORDER BY r."createdAt" DESC
      LIMIT 40
    `;
    return NextResponse.json({
      jobs: rows.map((job: any) => ({
        id: job.id,
        serviceName: job.serviceName,
        createdAt: job.createdAt,
        media: (job.media || []).map((item: any) => ({
          ...item,
          url: "/api/public/sweep-feet-job-media/" + item.id
        }))
      }))
    }, { headers: { "Cache-Control": "public, max-age=60, s-maxage=300" } });
  } catch (error) {
    console.error("Public Sweep Feet job gallery failed", error);
    return NextResponse.json({ error: "Unable to load the cleaning project gallery." }, { status: 500 });
  }
}
