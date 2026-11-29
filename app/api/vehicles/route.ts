import { NextRequest, NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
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
  } catch {
    return NextResponse.json({ error: "Vehicle inventory is temporarily unavailable." }, { status: 503 });
  }
}
