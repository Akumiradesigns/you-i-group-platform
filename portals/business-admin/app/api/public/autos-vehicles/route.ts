import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "no-store",
};
export const dynamic = "force-dynamic";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers });
}

export async function GET() {
  try {
    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ vehicles: [], error: "Autos inventory is not configured." }, { status: 503, headers });
    }
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      SELECT
        v."id", v."make", v."model", v."year", v."trim",
        v."vehicleType", v."mileageKm", v."condition"::text AS condition,
        v."priceKobo"::text AS "priceKobo", v."description",
        v."transmission", v."fuelType", v."exteriorColor",
        COALESCE((
          SELECT json_agg(json_build_object(
            'url', 'https://you-i-group-admin-production.up.railway.app/api/public/autos-vehicle-media/' || a."id",
            'altText', a."fileName",
            'mediaType', CASE WHEN a."contentType" LIKE 'video/%' THEN 'video' ELSE 'image' END
          ) ORDER BY a."createdAt", a."id")
          FROM public."BusinessAttachment" a
          WHERE a."businessId" = v."businessId"
            AND a."relatedEntityType" = 'Vehicle'
            AND a."relatedEntityId" = v."id"
            AND a."category" IN ('image','video')
            AND a."isPublic" = TRUE
        ), '[]'::json) AS images
      FROM public."Vehicle" v
      INNER JOIN public."Business" b ON b."id" = v."businessId" AND b."slug" = 'autos' AND b."isActive" = TRUE
      WHERE v."isActive" = TRUE AND v."availability" = 'AVAILABLE'
      ORDER BY v."year" DESC, v."createdAt" DESC
      LIMIT 100
    `;
    return NextResponse.json({
      vehicles: rows.map((v: any) => ({
        id: String(v.id),
        make: v.make,
        model: v.model,
        year: Number(v.year),
        trim: v.trim,
        vehicleType: v.vehicleType,
        mileageKm: v.mileageKm === null ? null : Number(v.mileageKm),
        condition: String(v.condition),
        priceKobo: String(v.priceKobo),
        description: v.description,
        transmission: v.transmission,
        fuelType: v.fuelType,
        exteriorColor: v.exteriorColor,
        images: Array.isArray(v.images) ? v.images : [],
      })),
    }, { headers });
  } catch (error) {
    console.error("Public Autos vehicle inventory failed", error);
    return NextResponse.json({ vehicles: [], error: "Vehicle inventory is temporarily unavailable." }, { status: 503, headers });
  }
}
