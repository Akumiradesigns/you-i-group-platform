import type { Metadata } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://you-i-group-platform-production.up.railway.app";

export const metadata: Metadata = {
  title: "STRUCTURAL | Civil Engineering, Construction & Property Development",
  description: "STRUCTURAL delivers civil engineering, building and construction, project management, property development and site assessment services in Nigeria.",
  keywords: ["civil engineering Nigeria", "building and construction Nigeria", "project management Nigeria", "property development Nigeria", "site assessment Nigeria", "STRUCTURAL"],
  openGraph: {
    title: "STRUCTURAL | Civil Engineering, Construction & Property Development",
    description: "Engineering, construction and property development services from STRUCTURAL.",
    siteName: "YOU & I GROUP OF COMPANIES",
    type: "website"
  }
};

export default function StructuralLayout({ children }: { children: React.ReactNode }) {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "GeneralContractor",
    name: "STRUCTURAL",
    url: `${siteUrl}/business/structural`,
    description: "Civil engineering, construction, project management and property development services in Nigeria.",
    areaServed: { "@type": "Country", name: "Nigeria" }
  };
  return <>{children}<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} /></>;
}
