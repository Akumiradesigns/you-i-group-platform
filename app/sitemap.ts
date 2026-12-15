import type { MetadataRoute } from "next";
import { businesses } from "@/lib/businesses";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://you-i-group-platform-production.up.railway.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    { url: siteUrl, lastModified, changeFrequency: "weekly", priority: 1 },
    ...businesses.map((business) => ({
      url: `${siteUrl}/business/${business.slug}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.85
    })),
    { url: `${siteUrl}/business/structural/about`, lastModified, changeFrequency: "monthly", priority: 0.55 },
    { url: `${siteUrl}/business/structural/impact`, lastModified, changeFrequency: "monthly", priority: 0.55 }
  ];
}
