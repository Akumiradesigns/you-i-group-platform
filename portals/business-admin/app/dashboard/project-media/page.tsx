import { redirect } from "next/navigation";
import Link from "next/link";
import { getBusinessForSlug } from "@/lib/auth/business-access";
import GeneralProjectMediaManager from "./general-project-media-manager";

export const dynamic = "force-dynamic";

const businessNames: Record<string, string> = {
  creation: "You & I Creation",
  management: "You & I Management",
  "sweep-feet": "Sweep Feet Cleaning Services",
  autos: "You & I Autos",
  structural: "Structural",
};

export default async function GeneralProjectMediaPage({
  searchParams,
}: {
  searchParams: Promise<{ business?: string }>;
}) {
  const params = await searchParams;
  const slug = (params.business || "").trim();
  if (!Object.prototype.hasOwnProperty.call(businessNames, slug)) redirect("/dashboard");

  const result = await getBusinessForSlug(slug);
  if (!result.ok) {
    if (result.status === 401) redirect("/auth/sign-in");
    return <main style={{ maxWidth: 720, margin: "10vh auto", padding: 24 }}><h1>Access not authorised</h1><p>{result.error}</p></main>;
  }
  if (!result.access.isGroupAdmin && result.business.role === "STAFF") {
    return <main style={{ maxWidth: 720, margin: "10vh auto", padding: 24 }}><h1>Administrator access required</h1><p>General Project Media is available to the Group Owner and authorised business administrators.</p><p><Link href={`/dashboard?business=${encodeURIComponent(slug)}`}>Return to workspace</Link></p></main>;
  }

  const businessName = businessNames[slug];
  return (
    <main style={{ maxWidth: 1120, margin: "0 auto", padding: "30px 18px 64px" }}>
      <p style={{ margin: "0 0 14px" }}><Link href={`/dashboard?business=${encodeURIComponent(slug)}`} style={{ color: "#555" }}>← {businessName} workspace</Link></p>
      <header style={{ marginBottom: 22 }}>
        <p style={{ color: "#777", letterSpacing: 1.5, fontSize: 11, fontWeight: 700, margin: "0 0 7px" }}>{businessName.toUpperCase()}</p>
        <h1 style={{ margin: "0 0 8px", fontSize: 28 }}>General Project Media</h1>
        <p style={{ color: "#666", lineHeight: 1.6, maxWidth: 760, margin: 0 }}>Upload and keep project photos and videos here even when there is no customer, enquiry, product or project record to attach them to. Files are private and accessible only through this authorised business workspace. Nothing uploaded here is published to the customer website.</p>
      </header>
      <GeneralProjectMediaManager businessSlug={slug} />
    </main>
  );
}
