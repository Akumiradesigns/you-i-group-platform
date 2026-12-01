import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const connectionString = process.env.AUTOS_DATABASE_URL;
    if (!connectionString) {
      throw new Error("AUTOS_DATABASE_URL is not configured.");
    }

    const sql = neon(connectionString);
    const params = request.nextUrl.searchParams;
    const make = params.get("make")?.trim() || null;
    const vehicleType = params.get("type")?.trim() || null;
    const yearFromRaw = Number(params.get("yearFrom") || 0);
    const yearToRaw = Number(params.get("yearTo") || 0);
    const yearFrom = Number.isInteger(yearFromRaw) && yearFromRaw > 0 ? yearFromRaw : null;
    const yearTo = Number.isInteger(yearToRaw) && yearToRaw > 0 ? yearToRaw : null;
    const maxPriceKobo = params.get("maxPriceKobo");
    const validMaxPriceKobo = maxPriceKobo && /^\\d+$/.test(maxPriceKobo) ? BigInt(maxPriceKobo) : null;

    const companies = await sql`
      SELECT id, slug, name
      FROM public.companies
      WHERE slug = 'you-and-i-autos' AND is_active = true
      LIMIT 1
    `;
    const company = companies[0];
    if (!company) {
      return NextResponse.json({ error: "Autos business is not available." }, { status: 404 });
    }

    const vehicles = await sql`
      SELECT
        v.id,
        v.make,
        v.model,
        v.model_year AS year,
        v.trim,
        v.vehicle_type AS "vehicleType",
        v.mileage_km AS "mileageKm",
        upper(v.condition) AS condition,
        ((v.price_ngn * 100)::numeric(20, 0))::text AS "priceKobo",
        v.description,
        v.transmission,
        v.fuel_type AS "fuelType",
        v.exterior_color AS "exteriorColor",
        COALESCE(
          (
            SELECT json_agg(
              json_build_object('url', i.url, 'altText', i.alt_text)
              ORDER BY i.sort_order
            )
            FROM public.autos_vehicle_images i
            WHERE i.vehicle_id = v.id
              AND i.media_type = 'image'
          ),
          '[]'::json
        ) AS images
      FROM public.autos_vehicles v
      WHERE v.company_id = ${company.id}
        AND v.is_active = true
        AND v.availability = 'available'
        AND (${make}::text IS NULL OR v.make ILIKE '%' || ${make ?? ""} || '%' OR v.model ILIKE '%' || ${make ?? ""} || '%')
        AND (${vehicleType}::text IS NULL OR v.vehicle_type ILIKE ${vehicleType ?? ""})
        AND (${yearFrom}::integer IS NULL OR v.model_year >= ${yearFrom ?? 0})
        AND (${yearTo}::integer IS NULL OR v.model_year <= ${yearTo ?? 0})
        AND (${validMaxPriceKobo}::bigint IS NULL OR v.price_ngn * 100 <= ${validMaxPriceKobo ?? 0n})
      ORDER BY v.model_year DESC, v.created_at DESC
    `;

    return NextResponse.json(
      { business: { id: company.id, slug: company.slug, name: company.name }, vehicles },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Public Autos inventory GET failed", error);
    return NextResponse.json(
      { error: "Vehicle inventory is temporarily unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
