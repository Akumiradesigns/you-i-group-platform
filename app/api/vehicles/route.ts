import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const businessSlug = params.get("business") || "autos";
    const sql = neon(process.env.DATABASE_URL!);
    const businesses = await sql`SELECT id, slug, name FROM public.companies WHERE slug = 'you-and-i-autos' AND is_active = true LIMIT 1`;
    if (!businesses.length) return NextResponse.json({ error: "Business not found." }, { status: 404 });
    const business = { id: String(businesses[0].id), slug: businessSlug, name: String(businesses[0].name) };
    const rows = await sql`SELECT v.id, v.make, v.model, v.model_year, v.trim, v.vehicle_type, to_jsonb(v)->>'body_type' AS body_type, v.mileage_km, v.condition, v.price_ngn, v.description, v.transmission, v.fuel_type, v.exterior_color, COALESCE((SELECT json_agg(json_build_object('url', i.url, 'altText', NULL) ORDER BY i.sort_order) FROM public.autos_vehicle_images i WHERE i.vehicle_id = v.id AND i.media_type = 'image'), '[]'::json) AS images FROM public.autos_vehicles v WHERE v.company_id = ${business.id} AND v.is_active = true AND v.availability = 'available' ORDER BY v.model_year DESC, v.created_at DESC`;
    return NextResponse.json({
      business,
      vehicles: rows.map((v: any) => ({
        id: String(v.id), make: String(v.make), model: String(v.model), year: Number(v.model_year),
        trim: v.trim ?? null, vehicleType: String(v.vehicle_type ?? ""), bodyType: v.body_type ?? null,
        condition: String(v.condition ?? ""), priceKobo: String(Math.round(Number(v.price_ngn) * 100)),
        description: v.description ?? null, mileageKm: v.mileage_km == null ? null : Number(v.mileage_km),
        transmission: v.transmission ?? null, fuelType: v.fuel_type ?? null, exteriorColor: v.exterior_color ?? null,
        images: Array.isArray(v.images) ? v.images : []
      }))
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Public Autos inventory read failed", error);
    return NextResponse.json({ error: "Vehicle inventory is temporarily unavailable." }, { status: 503 });
  }
}
