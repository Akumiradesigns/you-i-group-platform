import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ error: "Vehicle offers are temporarily unavailable." }, { status: 503 });
    }
    const rows = await prisma.vehicle.findMany({
      where: {
        business: { slug: "autos", isActive: true },
        isActive: true,
        availability: "AVAILABLE",
        isSpecialOffer: true
      },
      select: {
        id: true, make: true, model: true, year: true, trim: true,
        vehicleType: true, mileageKm: true, condition: true, priceKobo: true,
        transmission: true, fuelType: true, availability: true,
        isActive: true, isSpecialOffer: true,
        images: { select: { url: true, mediaType: true }, orderBy: { sortOrder: "asc" } }
      },
      orderBy: { updatedAt: "desc" }
    });
    return NextResponse.json({
      vehicles: rows.map((v) => ({
        id: String(v.id), make: v.make, model: v.model, model_year: Number(v.year),
        trim: v.trim, vehicle_type: v.vehicleType,
        mileage_km: v.mileageKm === null ? null : Number(v.mileageKm),
        condition: v.condition.toLowerCase(), price_ngn: Number(v.priceKobo) / 100,
        transmission: v.transmission, fuel_type: v.fuelType,
        availability: v.availability.toLowerCase(), is_active: v.isActive,
        is_special_offer: v.isSpecialOffer,
        images: v.images.map((i) => ({ url: i.url, mediaType: i.mediaType }))
      }))
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Public Autos special offers", error);
    return NextResponse.json({ error: "Vehicle offers are temporarily unavailable." }, { status: 503 });
  }
}
