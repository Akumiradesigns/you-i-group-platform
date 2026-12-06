import { redirect } from "next/navigation";
import Link from "next/link";
import { getBusinessForSlug } from "@/lib/auth/business-access";
import CreationMediaManager from "./creation-media-manager";

export const dynamic = "force-dynamic";

export default async function CreationMediaPage() {
  const result = await getBusinessForSlug("creation");
  if (!result.ok) {
    if (result.status === 401) redirect("/auth/sign-in");
    return <main style={{ maxWidth: 720, margin: "10vh auto", padding: 24 }}><h1>Access not authorised</h1><p>{result.error}</p></main>;
  }
  return <main style={{ maxWidth: 1000, margin: "0 auto", padding: "30px 18px 60px" }}>
    <p style={{ margin: "0 0 14px" }}><Link href={"/dashboard?business=creation"} style={{ color: "#555" }}>← You &amp; I Creation workspace</Link></p>
    <header style={{ marginBottom: 22 }}>
      <p style={{ color: "#777", letterSpacing: 1.5, fontSize: 11, fontWeight: 700 }}>YOU &amp; I CREATION MEDIA MANAGER</p>
      <h1 style={{ margin: "0 0 8px", fontSize: 28 }}>Creation project gallery</h1>
      <p style={{ color: "#666", lineHeight: 1.6 }}>Create a named project, select its service category, and upload multiple photos and videos into that project's collection. Uploads save immediately without an approval step. Publish a project yourself when you want it displayed in the customer-facing Our Projects gallery.</p>
    </header>
    <CreationMediaManager />
  </main>;
}
