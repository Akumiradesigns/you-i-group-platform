import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$executeRaw`ALTER TABLE "Vehicle" ADD COLUMN IF NOT EXISTS "bodyType" TEXT`;
    const business = await prisma.business.findFirst({
      where: { slug: "autos", isActive: true },
      select: { id: true, slug: true, name: true },
    });
    if (!business) return NextResponse.json({ error: "Business not found." }, { status: 404 });

    const rows = await prisma.vehicle.findMany({
      where: { businessId: business.id, isActive: true, availability: "AVAILABLE" },
      include: { images: { orderBy: { sortOrder: "asc" } } },
      orderBy: [{ year: "desc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({
      business,
      vehicles: rows.map((v) => ({
        id: v.id,
        make: v.make,
        model: v.model,
        year: v.year,
        trim: v.trim,
        vehicleType: v.vehicleType,
        bodyType: v.bodyType,
        mileageKm: v.mileageKm,
        condition: v.condition,
        priceKobo: v.priceKobo.toString(),
        description: v.description,
        transmission: v.transmission,
        fuelType: v.fuelType,
        exteriorColor: v.exteriorColor,
        images: v.images.map((image) => ({ url: image.url, altText: image.altText })),
      })),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Public Autos inventory read failed", error);
    return NextResponse.json({ error: "Vehicle inventory is temporarily unavailable." }, { status: 503 });
  }
}
