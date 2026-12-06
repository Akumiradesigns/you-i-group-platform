import { redirect } from "next/navigation";
import Link from "next/link";
import { neon } from "@neondatabase/serverless";
import { getBusinessForSlug } from "@/lib/auth/business-access";
import CreationMediaManager from "./creation-media-manager";

export const dynamic = "force-dynamic";

export default async function CreationMediaPage() {
  const result = await getBusinessForSlug("creation");
  if (!result.ok) {
    if (result.status === 401) redirect("/auth/sign-in");
    return <main style={{ maxWidth: 720, margin: "10vh auto", padding: 24 }}><h1>Access not authorised</h1><p>{result.error}</p></main>;
  }
  if (!process.env.DATABASE_URL) return <main style={{ maxWidth: 900, margin: "0 auto", padding: 24 }}><h1>You &amp; I Creation Media Manager</h1><p>Database is not configured.</p></main>;
  const sql = neon(process.env.DATABASE_URL);
  const records = await sql`
    SELECT "id","reference","serviceName","status","createdAt"
    FROM public."ServiceRequest"
    WHERE "businessId"=${result.business.id}
    ORDER BY "createdAt" DESC
    LIMIT 200
  `;
  return <main style={{ maxWidth: 1000, margin: "0 auto", padding: "30px 18px 60px" }}>
    <p style={{ margin: "0 0 14px" }}><Link href={"/dashboard?business=creation"} style={{ color: "#555" }}>← You &amp; I Creation workspace</Link></p>
    <header style={{ marginBottom: 22 }}>
      <p style={{ color: "#777", letterSpacing: 1.5, fontSize: 11, fontWeight: 700 }}>YOU &amp; I CREATION MEDIA MANAGER</p>
      <h1 style={{ margin: "0 0 8px", fontSize: 28 }}>Interior service photos &amp; videos</h1>
      <p style={{ color: "#666", lineHeight: 1.6 }}>Upload photos and videos directly to the relevant service enquiry or project record. Uploads are saved immediately without an approval step and are available to authorised Creation administrators. They do not appear on the public website unless separately published.</p>
    </header>
    <CreationMediaManager records={records.map((record: any) => ({ id: String(record.id), reference: String(record.reference), serviceName: String(record.serviceName), status: String(record.status), createdAt: new Date(record.createdAt).toISOString() }))} />
  </main>;
}
