import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "You & I Creation | Private Administration",
  description: "Private administration portal for You & I Creation.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#f5f5f3", color: "#171717", fontFamily: "Arial, sans-serif" }}>
        {children}
      </body>
    </html>
  );
}
