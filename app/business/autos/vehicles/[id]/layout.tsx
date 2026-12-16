import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://you-i-group-platform-production.up.railway.app";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const vehicle = await prisma.vehicle.findFirst({
    where: { id, isActive: true, business: { slug: "autos", isActive: true } },
    select: {
      make: true,
      model: true,
      year: true,
      bodyType: true,
      vehicleType: true,
      description: true,
      images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, altText: true } }
    }
  });

  if (!vehicle) {
    return {
      title: "Vehicle details | YOU & I AUTOS",
      robots: { index: false, follow: true }
    };
  }

  const vehicleName = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
  const title = `${vehicleName} | YOU & I AUTOS`;
  const description = (vehicle.description?.trim() || `${vehicleName} available through YOU & I AUTOS. Explore vehicle details and contact our team about availability and sourcing in Nigeria.`).replace(/\\s+/g, " ").slice(0, 160);
  const canonical = `${siteUrl}/business/autos/vehicles/${id}`;
  const image = vehicle.images[0]?.url;

  return {
    title,
    description,
    keywords: [vehicle.make, vehicle.model, String(vehicle.year), vehicle.bodyType || vehicle.vehicleType, "cars for sale in Nigeria", "YOU & I AUTOS"],
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "YOU & I AUTOS",
      type: "website",
      ...(image ? { images: [{ url: image, alt: vehicle.images[0]?.altText || vehicleName }] } : {})
    },
    twitter: { card: "summary_large_image", title, description, ...(image ? { images: [image] } : {}) }
  };
}

export default function VehicleDetailLayout({ children }: { children: React.ReactNode }) {
  return children;
}
