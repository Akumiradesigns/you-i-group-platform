import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ error: "Vehicle offers are temporarily unavailable." }, { status: 503 });
    }
    const sql = neon(process.env.DATABASE_URL);
    await sql`ALTER TABLE public.autos_vehicles ADD COLUMN IF NOT EXISTS is_special_offer boolean NOT NULL DEFAULT false`;
    const companies = await sql`SELECT id FROM public.companies WHERE slug = 'you-and-i-autos' AND is_active = true LIMIT 1`;
    if (!companies.length) return NextResponse.json({ vehicles: [] }, { headers: { "Cache-Control": "no-store" } });
    const companyId = String(companies[0].id);
    const rows = await sql`
      SELECT v.id, v.make, v.model, v.model_year, v.trim, v.vehicle_type,
             v.mileage_km, v.condition, v.price_ngn, v.transmission, v.fuel_type,
             v.availability, v.is_active, v.is_special_offer,
             COALESCE((
               SELECT json_agg(json_build_object('url', i.url, 'mediaType', i.media_type) ORDER BY i.sort_order)
               FROM public.autos_vehicle_images i WHERE i.vehicle_id = v.id
             ), '[]'::json) AS images
      FROM public.autos_vehicles v
      WHERE v.company_id = ${companyId}
        AND v.is_active = true
        AND v.availability = 'available'
        AND v.is_special_offer = true
      ORDER BY v.updated_at DESC
    `;
    return NextResponse.json({
      vehicles: rows.map((v: any) => ({
        id: String(v.id), make: v.make, model: v.model, model_year: Number(v.model_year),
        trim: v.trim, vehicle_type: v.vehicle_type, mileage_km: v.mileage_km === null ? null : Number(v.mileage_km),
        condition: v.condition, price_ngn: Number(v.price_ngn), transmission: v.transmission,
        fuel_type: v.fuel_type, availability: v.availability, is_active: v.is_active,
        is_special_offer: v.is_special_offer, images: Array.isArray(v.images) ? v.images : []
      }))
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Public Autos special offers", error);
    return NextResponse.json({ error: "Vehicle offers are temporarily unavailable." }, { status: 503 });
  }
}
