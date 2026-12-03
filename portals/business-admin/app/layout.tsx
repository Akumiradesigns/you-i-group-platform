import type { Metadata } from "next";
export const metadata: Metadata = { title: "YOU & I Business | Private Administration", description: "Private business administration portal.", robots: { index: false, follow: false } };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body style={{ margin: 0, background: "#f5f5f3", color: "#171717", fontFamily: "Arial, sans-serif" }}>{children}</body></html>; }
