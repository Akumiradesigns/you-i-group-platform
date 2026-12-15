import type { MetadataRoute } from "next";
import { businesses } from "@/lib/businesses";
import { serviceSlug } from "@/lib/service-content";
import { prisma } from "@/lib/prisma";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://you-i-group-platform-production.up.railway.app";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();
  const servicePages = businesses.flatMap((business) => business.services.map((service) => ({
    url: `${siteUrl}/business/${business.slug}/services/${serviceSlug(service)}`,
    lastModified, changeFrequency: "monthly" as const, priority: 0.65
  })));
  let cataloguePages: MetadataRoute.Sitemap = [];
  try {
    const [categories, vehicles] = await Promise.all([
      prisma.category.findMany({ where: { business: { isActive: true } }, select: { slug: true, business: { select: { slug: true } } } }),
      prisma.vehicle.findMany({ where: { business: { slug: "autos", isActive: true }, isActive: true }, select: { id: true } })
    ]);
    cataloguePages = [
      ...categories.map((item) => ({ url: `${siteUrl}/business/${item.business.slug}/category/${item.slug}`, lastModified, changeFrequency: "weekly" as const, priority: 0.6 })),
      ...vehicles.map((item) => ({ url: `${siteUrl}/business/autos/vehicles/${item.id}`, lastModified, changeFrequency: "weekly" as const, priority: 0.7 }))
    ];
  } catch (error) {
    console.error("Sitemap catalogue lookup failed", error);
  }
  return [
    { url: siteUrl, lastModified, changeFrequency: "weekly", priority: 1 },
    ...businesses.map((business) => ({
      url: `${siteUrl}/business/${business.slug}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.85
    })),
    { url: `${siteUrl}/business/structural/about`, lastModified, changeFrequency: "monthly", priority: 0.55 },
    { url: `${siteUrl}/business/structural/impact`, lastModified, changeFrequency: "monthly", priority: 0.55 },
    { url: `${siteUrl}/partner-with-us`, lastModified, changeFrequency: "monthly", priority: 0.45 },
    ...servicePages,
    ...cataloguePages
  ];
}
