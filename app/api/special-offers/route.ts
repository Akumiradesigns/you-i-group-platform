import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ error: "Vehicle offers are temporarily unavailable." }, { status: 503 });
    }
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      SELECT v."id", v."make", v."model", v."year" AS model_year, v."trim",
             v."vehicleType" AS vehicle_type, v."mileageKm" AS mileage_km,
             LOWER(v."condition"::text) AS condition, (v."priceKobo"::numeric / 100)::text AS price_ngn,
             v."transmission", v."fuelType" AS fuel_type,
             LOWER(v."availability"::text) AS availability,
             v."isActive" AS is_active, v."isSpecialOffer" AS is_special_offer,
             COALESCE((
               SELECT json_agg(json_build_object('url', i."url", 'mediaType', i."mediaType") ORDER BY i."sortOrder")
               FROM public."VehicleImage" i WHERE i."vehicleId" = v."id"
             ), '[]'::json) AS images
      FROM public."Vehicle" v
      JOIN public."Business" b ON b."id" = v."businessId"
      WHERE b."slug" = 'autos'
        AND b."isActive" = true
        AND v."isActive" = true
        AND v."availability" = 'AVAILABLE'::public."VehicleAvailability"
        AND v."isSpecialOffer" = true
      ORDER BY v."updatedAt" DESC
    `;
    return NextResponse.json({
      vehicles: rows.map((v: any) => ({
        id: String(v.id), make: v.make, model: v.model, model_year: Number(v.model_year),
        trim: v.trim, vehicle_type: v.vehicle_type,
        mileage_km: v.mileage_km === null ? null : Number(v.mileage_km),
        condition: v.condition, price_ngn: Number(v.price_ngn),
        transmission: v.transmission, fuel_type: v.fuel_type,
        availability: v.availability, is_active: v.is_active,
        is_special_offer: v.is_special_offer, images: Array.isArray(v.images) ? v.images : []
      }))
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Public Autos special offers", error);
    return NextResponse.json({ error: "Vehicle offers are temporarily unavailable." }, { status: 503 });
  }
}
