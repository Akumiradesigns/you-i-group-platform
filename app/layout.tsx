import type { Metadata } from "next";
import { Barlow_Condensed, Bodoni_Moda, Cormorant_Garamond, DM_Sans, Lora, Manrope, Playfair_Display, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/components/cart-provider";

const playfair = Playfair_Display({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-playfair", display: "swap" });
const dmSans = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-dm-sans", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-manrope", display: "swap" });
const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-cormorant", display: "swap" });
const lora = Lora({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-lora", display: "swap" });
const bodoniModa = Bodoni_Moda({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-bodoni-moda", display: "swap" });
const barlowCondensed = Barlow_Condensed({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-barlow-condensed", display: "swap" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-space-grotesk", display: "swap" });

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
      <body className={[
        playfair.variable,
        dmSans.variable,
        manrope.variable,
        cormorant.variable,
        lora.variable,
        bodoniModa.variable,
        barlowCondensed.variable,
        spaceGrotesk.variable
      ].join(" ")}><CartProvider>{children}</CartProvider></body>
    </html>
  );
}
