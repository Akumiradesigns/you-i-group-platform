// Public media routes share the same Autos database as the private business portal.
import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";

const publicHeaders = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Cache-Control": "no-store" };
export const dynamic = "force-dynamic";
export async function OPTIONS() { return new NextResponse(null, { status: 204, headers: publicHeaders }); }
export async function GET() {
  try {
    if (!process.env.DATABASE_URL) return NextResponse.json({ films: [] }, { headers: publicHeaders });
    const sql = neon(process.env.DATABASE_URL);
    await sql`ALTER TABLE public."BusinessAttachment" ADD COLUMN IF NOT EXISTS "filmTitle" TEXT`;
    await sql`
      INSERT INTO public."VehicleImage" ("id","vehicleId","url","altText","sortOrder")
      SELECT md5(a."id" || '-autos-public-photo'),a."relatedEntityId",
        'https://you-i-group-admin-production.up.railway.app/api/public/autos-vehicle-media/' || a."id",
        a."fileName",
        COALESCE((SELECT MAX(i."sortOrder")+1 FROM public."VehicleImage" i WHERE i."vehicleId"=a."relatedEntityId"),0)
          + ROW_NUMBER() OVER (PARTITION BY a."relatedEntityId" ORDER BY a."createdAt",a."id")::int - 1
      FROM public."BusinessAttachment" a
      INNER JOIN public."Business" b ON b."id"=a."businessId" AND b."slug"='autos'
      INNER JOIN public."Vehicle" v ON v."id"=a."relatedEntityId" AND v."businessId"=a."businessId"
      WHERE a."category"='image' AND a."contentType" LIKE 'image/%'
        AND a."relatedEntityType"='Vehicle'
        AND NOT EXISTS (SELECT 1 FROM public."VehicleImage" i WHERE i."url"='https://you-i-group-admin-production.up.railway.app/api/public/autos-vehicle-media/' || a."id")
      ON CONFLICT DO NOTHING
    `;
    const rows = await sql`
      SELECT a."id",a."fileName",a."filmTitle",a."contentType",a."createdAt",
        v."make",v."model",v."year",v."condition",
        (SELECT i."url" FROM public."VehicleImage" i WHERE i."vehicleId"=v."id" ORDER BY i."sortOrder" ASC LIMIT 1) AS "posterUrl"
      FROM public."BusinessAttachment" a
      INNER JOIN public."Business" b ON b."id"=a."businessId" AND b."slug"='autos'
      LEFT JOIN public."Vehicle" v ON v."id"=a."relatedEntityId" AND a."relatedEntityType"='Vehicle'
      WHERE a."category"='video'
        AND a."contentType" LIKE 'video/%'
        AND (
          (a."relatedEntityType"='Vehicle' AND v."isActive"=TRUE)
          OR (a."relatedEntityType"='AutosGallery' AND a."relatedEntityId"='auto-film-collection')
        )
      ORDER BY a."createdAt" DESC
      LIMIT 100
    `;
    return NextResponse.json({ films: rows.map((row:any) => ({
      id: row.id,
      title: row.make || row.filmTitle || "Featured Vehicle Film",
      category: row.condition ? String(row.condition).replaceAll("_"," ").toUpperCase() : "",
      description: "Vehicle film from the You & I Autos collection.",
      contentType: row.contentType,
      poster: row.posterUrl || null,
      src: "/api/public/autos-vehicle-media/" + row.id,
      createdAt: row.createdAt
    })) }, { headers: publicHeaders });
  } catch (error) {
    console.error("Public Autos film collection failed", error);
    return NextResponse.json({ films: [] }, { headers: publicHeaders });
  }
}
