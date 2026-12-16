import type { Metadata } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://you-i-group-platform-production.up.railway.app";

export const metadata: Metadata = {
  title: "Vehicles for Sale in Nigeria | YOU & I AUTOS",
  description: "Explore available vehicles from YOU & I AUTOS, including brand-new, preorder, foreign-used and Nigerian-used cars. Browse the collection and enquire about sourcing in Nigeria.",
  keywords: ["cars for sale in Nigeria", "luxury cars Nigeria", "vehicle sourcing Nigeria", "brand new cars Nigeria", "foreign used cars Nigeria", "YOU & I AUTOS"],
  alternates: { canonical: `${siteUrl}/business/autos/vehicles` },
  openGraph: {
    title: "Vehicles for Sale in Nigeria | YOU & I AUTOS",
    description: "Browse the YOU & I AUTOS vehicle collection and enquire about your preferred vehicle.",
    url: `${siteUrl}/business/autos/vehicles`,
    siteName: "YOU & I GROUP OF COMPANIES",
    type: "website"
  }
};

export default function VehiclesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
