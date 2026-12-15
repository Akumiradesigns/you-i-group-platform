import type { Metadata } from "next";
import "./globals.css";
import "./management-luxury.css";
import { CartProvider } from "@/components/cart-provider";
import { WishlistProvider } from "@/components/wishlist-provider";
import WebsiteAnalytics from "@/components/website-analytics";


export const metadata: Metadata = {
  title: "YOU & I GROUP OF COMPANIES",
  description: "One group. Five specialist businesses. Explore our services, products and projects.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://you-i-group-platform-production.up.railway.app"),
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
  openGraph: {
    title: "YOU & I GROUP OF COMPANIES",
    description: "One group. Five specialist businesses.",
    type: "website"
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><CartProvider><WishlistProvider>{children}</WishlistProvider></CartProvider><WebsiteAnalytics /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({  "@context": "https://schema.org", "@type": "Organization",  name: "YOU & I GROUP OF COMPANIES",  url: process.env.NEXT_PUBLIC_SITE_URL || "https://you-i-group-platform-production.up.railway.app",  areaServed: { "@type": "Country", name: "Nigeria" },  subOrganization: ["creation", "management", "sweep-feet", "autos", "structural"].map((slug) => ({    "@type": "Organization",    name: slug === "sweep-feet" ? "SWEEP FEET CLEANING SERVICES" : slug === "structural" ? "STRUCTURAL" : `YOU & I ${slug.toUpperCase()}`,    url: `${process.env.NEXT_PUBLIC_SITE_URL || "https://you-i-group-platform-production.up.railway.app"}/business/${slug}`  }))}).replace(/</g, "\\u003c") }} /></body>
    </html>
  );
}
