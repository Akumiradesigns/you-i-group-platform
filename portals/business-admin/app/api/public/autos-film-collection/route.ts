import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    if (!process.env.DATABASE_URL) return NextResponse.json({ films: [] }, { headers: { "Cache-Control": "no-store" } });
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      SELECT a."id",a."fileName",a."contentType",a."createdAt",
        v."make",v."model",v."year",v."condition"
      FROM public."BusinessAttachment" a
      INNER JOIN public."Business" b ON b."id"=a."businessId" AND b."slug"='autos'
      LEFT JOIN public."Vehicle" v ON v."id"=a."relatedEntityId" AND a."relatedEntityType"='Vehicle'
      WHERE a."isPublic"=TRUE AND a."category"='video'
        AND a."contentType" LIKE 'video/%'
        AND a."relatedEntityType"='Vehicle'
        AND v."isActive"=TRUE
      ORDER BY a."createdAt" DESC
      LIMIT 100
    `;
    return NextResponse.json({ films: rows.map((row:any) => ({
      id: row.id,
      title: [row.year,row.make,row.model].filter(Boolean).join(" ") || row.fileName,
      category: String(row.condition || "VEHICLE SHOWCASE").replaceAll("_"," ").toUpperCase(),
      description: "Vehicle film from the You & I Autos collection.",
      contentType: row.contentType,
      src: "/api/public/autos-vehicle-media/" + row.id,
      createdAt: row.createdAt
    })) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Public Autos film collection failed", error);
    return NextResponse.json({ films: [] }, { headers: { "Cache-Control": "no-store" } });
  }
}
