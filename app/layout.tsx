import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "@/components/cart-provider";
import WebsiteAnalytics from "@/components/website-analytics";


export const metadata: Metadata = {
  title: "YOU & I GROUP OF COMPANIES",
  description: "One group. Five specialist businesses. Explore our services, products and projects.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://you-i-group-platform-production.up.railway.app"),
  openGraph: {
    title: "YOU & I GROUP OF COMPANIES",
    description: "One group. Five specialist businesses.",
    type: "website"
  },
  verification: process.env.GOOGLE_SITE_VERIFICATION
    ? { google: process.env.GOOGLE_SITE_VERIFICATION }
    : undefined
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><CartProvider>{children}</CartProvider><WebsiteAnalytics /></body>
    </html>
  );
}
