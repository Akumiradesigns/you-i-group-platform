import type { MetadataRoute } from "next";
import { businesses } from "@/lib/businesses";
import { serviceSlug } from "@/lib/service-content";

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://you-i-group-platform-production.up.railway.app").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const core: MetadataRoute.Sitemap = [
    { url: siteUrl, changeFrequency: "weekly", priority: 1 },
  ];

  const businessPages: MetadataRoute.Sitemap = businesses.map((business) => ({
    url: `${siteUrl}/business/${business.slug}`,
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  const servicePages: MetadataRoute.Sitemap = businesses.flatMap((business) =>
    business.services.map((service) => ({
      url: `${siteUrl}/business/${business.slug}/services/${serviceSlug(service)}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  );

  const additional: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/business/structural/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/business/structural/impact`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/business/autos/vehicles`, changeFrequency: "daily", priority: 0.8 },
    { url: `${siteUrl}/business/autos/videos`, changeFrequency: "weekly", priority: 0.5 },
  ];

  return [...core, ...businessPages, ...servicePages, ...additional];
}
