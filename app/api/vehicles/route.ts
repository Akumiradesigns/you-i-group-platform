import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getPrismaClient } from "@/lib/prisma";

export const dynamic = "force-dynamic";

async function getAutosVehicles(request: NextRequest) {
  const databaseUrl = process.env.AUTOS_DATABASE_URL;
  if (!databaseUrl) return null;

  const sql = neon(databaseUrl);
  const params = request.nextUrl.searchParams;
  const requestedBusinessSlug = params.get("business") || "autos";
  const businessSlug = requestedBusinessSlug === "autos" ? "you-and-i-autos" : requestedBusinessSlug;
  const make = params.get("make")?.trim() || null;
  const vehicleType = params.get("type")?.trim() || null;
  const yearFromValue = Number(params.get("yearFrom") || 0);
  const yearToValue = Number(params.get("yearTo") || 0);
  const maxPriceKobo = params.get("maxPriceKobo");
  const maxPriceNaira = maxPriceKobo && /^\d+$/.test(maxPriceKobo)
    ? Number(maxPriceKobo) / 100
    : null;

  const businesses = await sql`
    SELECT id, slug, name
    FROM public.companies
    WHERE slug = ${businessSlug} AND is_active = true
    LIMIT 1
  `;
  const business = businesses[0];
  if (!business) {
    return NextResponse.json({ error: "Business not found." }, { status: 404 });
  }

  const vehicles = await sql`
    SELECT
      v.id, v.company_id, v.make, v.model, v.model_year, v.trim,
      v.vehicle_type, v.mileage_km, v.condition, v.price_ngn,
      v.description, v.transmission, v.fuel_type, v.exterior_color,
      v.availability, v.is_active, v.created_at, v.updated_at,
      COALESCE((
        SELECT json_agg(
          json_build_object('url', i.url, 'altText', i.alt_text)
          ORDER BY i.sort_order ASC
        )
        FROM public.autos_vehicle_images i
        WHERE i.vehicle_id = v.id
      ), '[]'::json) AS images
    FROM public.autos_vehicles v
    WHERE v.company_id = ${business.id}
      AND v.is_active = true
      AND v.availability = 'available'
      AND (${make}::text IS NULL OR v.make ILIKE '%' || ${make || ""} || '%')
      AND (${vehicleType}::text IS NULL OR v.vehicle_type ILIKE ${vehicleType || ""})
      AND (${yearFromValue > 0 ? yearFromValue : null}::integer IS NULL OR v.model_year >= ${yearFromValue})
      AND (${yearToValue > 0 ? yearToValue : null}::integer IS NULL OR v.model_year <= ${yearToValue})
      AND (${maxPriceNaira}::numeric IS NULL OR v.price_ngn <= ${maxPriceNaira})
    ORDER BY v.model_year DESC, v.created_at DESC
  `;

  return NextResponse.json({
    business: { id: business.id, slug: business.slug, name: business.name },
    vehicles: vehicles.map((vehicle: any) => ({
      id: vehicle.id,
      businessId: vehicle.company_id,
      make: vehicle.make,
      model: vehicle.model,
      year: vehicle.model_year,
      trim: vehicle.trim,
      vehicleType: vehicle.vehicle_type,
      mileageKm: vehicle.mileage_km,
      condition: String(vehicle.condition).toUpperCase(),
      priceKobo: String(Math.round(Number(vehicle.price_ngn) * 100)),
      description: vehicle.description,
      transmission: vehicle.transmission,
      fuelType: vehicle.fuel_type,
      exteriorColor: vehicle.exterior_color,
      availability: String(vehicle.availability).toUpperCase(),
      isActive: vehicle.is_active,
      images: Array.isArray(vehicle.images) ? vehicle.images : [],
      createdAt: vehicle.created_at,
      updatedAt: vehicle.updated_at
    }))
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: NextRequest) {
  try {
    if (["autos", "you-and-i-autos"].includes(request.nextUrl.searchParams.get("business") || "autos")) {
      const autosResponse = await getAutosVehicles(request);
      if (autosResponse) return autosResponse;
    }

    const prisma = getPrismaClient();
    const params = request.nextUrl.searchParams;
    const businessSlug = params.get("business") || "autos";
    const make = params.get("make")?.trim();
    const vehicleType = params.get("type")?.trim();
    const yearFrom = Number(params.get("yearFrom") || 0);
    const yearTo = Number(params.get("yearTo") || 0);
    const maxPriceKobo = params.get("maxPriceKobo");

    const business = await prisma.business.findUnique({
      where: { slug: businessSlug, isActive: true },
      select: { id: true, slug: true, name: true }
    });
    if (!business) return NextResponse.json({ error: "Business not found." }, { status: 404 });

    const vehicles = await prisma.vehicle.findMany({
      where: {
        businessId: business.id,
        isActive: true,
        availability: "AVAILABLE",
        ...(make ? { make: { contains: make, mode: "insensitive" } } : {}),
        ...(vehicleType ? { vehicleType: { equals: vehicleType, mode: "insensitive" } } : {}),
        ...(yearFrom > 0 ? { year: { gte: yearFrom } } : {}),
        ...(yearTo > 0 ? { year: { lte: yearTo } } : {}),
        ...(maxPriceKobo && /^\d+$/.test(maxPriceKobo) ? { priceKobo: { lte: BigInt(maxPriceKobo) } } : {})
      },
      include: { images: { orderBy: { sortOrder: "asc" }, select: { url: true, altText: true } } },
      orderBy: [{ year: "desc" }, { createdAt: "desc" }]
    });

    return NextResponse.json({
      business,
      vehicles: vehicles.map((vehicle) => ({
        ...vehicle,
        priceKobo: vehicle.priceKobo.toString()
      }))
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Vehicle catalogue GET failed", error);
    return NextResponse.json({ error: "Vehicle inventory is temporarily unavailable." }, { status: 503 });
  }
}
