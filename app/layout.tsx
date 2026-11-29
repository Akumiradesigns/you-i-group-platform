import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "YOU & I GROUP OF COMPANIES",
  description: "One group. Five specialist businesses. Explore our services, products and projects.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://youandicreation.site"),
  openGraph: {
    title: "YOU & I GROUP OF COMPANIES",
    description: "One group. Five specialist businesses.",
    type: "website"
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
