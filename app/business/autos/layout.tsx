import type { Metadata } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://you-i-group-platform-production.up.railway.app";

export const metadata: Metadata = {
  title: "YOU & I AUTOS | Vehicle Sales, Sourcing & Rentals in Nigeria",
  description: "Explore vehicle sales, preorder, sourcing and car rental services from YOU & I AUTOS. Find your preferred vehicle and speak with our team in Nigeria.",
  keywords: ["cars for sale in Nigeria", "vehicle sourcing Nigeria", "car rentals Nigeria", "preorder vehicles Nigeria", "luxury cars Nigeria", "YOU & I AUTOS"],
  openGraph: {
    title: "YOU & I AUTOS | Vehicle Sales, Sourcing & Rentals in Nigeria",
    description: "Vehicle sales, sourcing, preorder and rental services from YOU & I AUTOS.",
    siteName: "YOU & I GROUP OF COMPANIES",
    type: "website"
  }
};

export default function AutosLayout({ children }: { children: React.ReactNode }) {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "AutoDealer",
    name: "YOU & I AUTOS",
    url: `${siteUrl}/business/autos`,
    description: "Vehicle sales, sourcing, preorder and car rental services in Nigeria.",
    areaServed: { "@type": "Country", name: "Nigeria" }
  };
  return <>{children}<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} /></>;
}
