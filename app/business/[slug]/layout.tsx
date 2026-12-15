import type { Metadata } from "next";
import BusinessSupportLink from "./support-link";
import { businesses, getBusiness } from "@/lib/businesses";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://you-i-group-platform-production.up.railway.app";

export function generateStaticParams() {
  return businesses.map((business) => ({ slug: business.slug }));
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const business = getBusiness(slug);
  if (!business) return {};

  const title = `${business.name} | YOU & I GROUP OF COMPANIES`;
  const description = `${business.summary} Explore ${business.name} services and offerings from YOU & I GROUP OF COMPANIES.`;
  const canonical = `${siteUrl}/business/${business.slug}`;

  return {
    title,
    description,
    keywords: [business.name, ...business.services, "YOU & I GROUP OF COMPANIES", "Nigeria"],
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "YOU & I GROUP OF COMPANIES",
      type: "website"
    },
    twitter: { card: "summary_large_image", title, description }
  };
}

export default async function BusinessLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const business = getBusiness(slug);
  const structuredData = business ? {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: business.name,
    description: business.summary,
    url: `${siteUrl}/business/${business.slug}`,
    areaServed: { "@type": "Country", name: "Nigeria" },
    serviceType: business.services
  } : null;
  return <>{children}{structuredData && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />}<BusinessSupportLink slug={slug} /></>;
}
