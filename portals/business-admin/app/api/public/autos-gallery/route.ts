import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
export const dynamic = "force-dynamic";
const galleries = ["brand-new-preorder","foreign-used","nigerian-used","full-car-collection"];
export async function GET() {
  try {
    if (!process.env.DATABASE_URL) return NextResponse.json({ galleries: {} }, { headers: { "Cache-Control": "no-store" } });
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      SELECT a."id",a."fileName",a."contentType",a."relatedEntityId",a."createdAt"
      FROM public."BusinessAttachment" a
      INNER JOIN public."Business" b ON b."id"=a."businessId" AND b."slug"='autos'
      WHERE a."relatedEntityType"='AutosGallery'
        AND a."relatedEntityId" = ANY(${galleries})
        AND a."category"='image' AND a."contentType" LIKE 'image/%'
        AND a."isPublic"=TRUE
      ORDER BY a."createdAt" DESC
      LIMIT 300
    `;
    const result: Record<string, any[]> = Object.fromEntries(galleries.map(key => [key, []]));
    for (const row of rows) result[String(row.relatedEntityId)].push({
      id: row.id, fileName: row.fileName, contentType: row.contentType,
      src: "/api/public/autos-vehicle-media/" + row.id, createdAt: row.createdAt
    });
    return NextResponse.json({ galleries: result }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Public Autos photo galleries failed", error);
    return NextResponse.json({ galleries: {} }, { headers: { "Cache-Control": "no-store" } });
  }
}
