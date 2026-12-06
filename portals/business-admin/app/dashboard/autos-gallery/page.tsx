import { redirect } from "next/navigation";
import Link from "next/link";
import { getBusinessForSlug } from "@/lib/auth/business-access";
import AutosGalleryManager from "./gallery-manager";

export const dynamic = "force-dynamic";

export default async function AutosGalleryPage() {
  const access = await getBusinessForSlug("autos");
  if (!access.ok) {
    if (access.status === 401) redirect("/auth/sign-in");
    return <main style={{ maxWidth: 720, margin: "10vh auto", padding: 24 }}><h1>Access not authorised</h1><p>{access.error}</p></main>;
  }
  if (access.business.role === "STAFF") return <main style={{ maxWidth: 720, margin: "10vh auto", padding: 24 }}><h1>Access restricted</h1><p>Only Autos administrators and the Group Owner can manage public vehicle galleries.</p></main>;
  return <main style={{ maxWidth: 1120, margin: "0 auto", padding: "30px 18px 60px" }}>
    <p><Link href="/dashboard?business=autos" style={{ color: "#555" }}>← You &amp; I Autos workspace</Link></p>
    <header style={{ margin: "22px 0" }}>
      <p style={{ color: "#a32020", letterSpacing: 1.5, fontSize: 11, fontWeight: 800 }}>YOU &amp; I AUTOS · PUBLIC GALLERY MANAGEMENT</p>
      <h1 style={{ fontSize: 28, margin: "0 0 8px" }}>Autos Gallery Management</h1>
      <p style={{ color: "#666", lineHeight: 1.6 }}>Manage each public vehicle gallery separately. Vehicle photos and films publish immediately after upload. Ownership documents remain private and are not accepted here.</p>
    </header>
    <AutosGalleryManager />
  </main>;
}
