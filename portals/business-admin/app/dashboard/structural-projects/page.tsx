import { redirect } from "next/navigation";
import Link from "next/link";
import StructuralProjectsManager from "./structural-projects-manager";
import { getBusinessForSlug } from "@/lib/auth/business-access";

export const dynamic = "force-dynamic";

export default async function StructuralProjectsPage() {
  const result = await getBusinessForSlug("structural");
  if (!result.ok) {
    if (result.status === 401) redirect("/auth/sign-in");
    return <main style={{ maxWidth: 720, margin: "10vh auto", padding: 24 }}><h1>Access not authorised</h1><p>{result.error}</p></main>;
  }
  return <main style={{ maxWidth: 1100, margin: "0 auto", padding: "30px 18px 60px" }}>
    <p style={{ margin: "0 0 14px" }}><Link href="/dashboard?business=structural" style={{ color: "#555" }}>← Structural workspace</Link></p>
    <header style={{ marginBottom: 22 }}>
      <p style={{ color: "#777", letterSpacing: 1.5, fontSize: 11, fontWeight: 700 }}>STRUCTURAL · PRIVATE PROJECT ADMINISTRATION</p>
      <h1 style={{ margin: "0 0 8px", fontSize: 28 }}>Projects, site progress &amp; documents</h1>
      <p style={{ color: "#666", lineHeight: 1.6 }}>Review project enquiries, keep progress records and attach drawings, plans, reports, site photos, videos and contracts. Attachments are private to authorised administrators unless separately approved for customer publication.</p>
    </header>
    <StructuralProjectsManager />
  </main>;
}
