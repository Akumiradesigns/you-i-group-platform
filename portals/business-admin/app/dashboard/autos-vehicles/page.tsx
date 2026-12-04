import { neon } from "@neondatabase/serverless";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getBusinessForSlug } from "@/lib/auth/business-access";

export const dynamic = "force-dynamic";

const money = (value: unknown) => "₦" + Number(value || 0).toLocaleString("en-NG", { maximumFractionDigits: 0 });
const statusLabel = (value: string) => value === "available" ? "Available" : value === "reserved" ? "Reserved" : value === "sold" ? "Sold" : value;

export default async function AutosVehiclesPage() {
  const access = await getBusinessForSlug("autos");
  if (!access.ok) {
    if (access.status === 401) redirect("/auth/sign-in");
    return <main style={{ maxWidth: 720, margin: "10vh auto", padding: 24 }}><h1>Access not authorised</h1><p>{access.error}</p></main>;
  }
  if (!process.env.DATABASE_URL) return <main style={{ maxWidth: 900, margin: "0 auto", padding: 24 }}><h1>Autos inventory</h1><p>The shared database is not configured.</p></main>;

  let vehicles: any[] = [];
  let error = "";
  try {
    const sql = neon(process.env.DATABASE_URL);
    const companies = await sql`SELECT id FROM public.companies WHERE slug='you-and-i-autos' AND is_active=true LIMIT 1`;
    if (!companies.length) throw new Error("The Autos inventory source has not been provisioned.");
    vehicles = await sql`
      SELECT v.id,v.make,v.model,v.model_year,v.trim,v.vehicle_type,v.mileage_km,v.condition,
        v.price_ngn::text AS price_ngn,v.purchase_cost_ngn::text AS purchase_cost_ngn,
        v.sold_price_ngn::text AS sold_price_ngn,v.availability,v.is_active,v.created_at,
        (SELECT COUNT(*)::int FROM public.autos_vehicle_images i WHERE i.vehicle_id=v.id) AS media_count
      FROM public.autos_vehicles v
      WHERE v.company_id=${String(companies[0].id)} AND v.is_active=true
      ORDER BY v.created_at DESC
      LIMIT 500
    `;
  } catch (cause) {
    console.error("Unified Autos inventory read failed", cause);
    error = "Vehicle inventory could not be loaded. The shared Autos data source may not be configured yet.";
  }

  const active = vehicles.length;
  const available = vehicles.filter(v => v.availability === "available").length;
  const reserved = vehicles.filter(v => v.availability === "reserved").length;
  const sold = vehicles.filter(v => v.availability === "sold").length;

  return <main style={{ maxWidth: 1120, margin: "0 auto", padding: "30px 18px 60px" }}>
    <p><Link href="/dashboard?business=autos" style={{ color: "#555" }}>← You &amp; I Autos workspace</Link></p>
    <header style={{ margin: "22px 0" }}>
      <p style={{ color: "#a32020", letterSpacing: 1.5, fontSize: 11, fontWeight: 800 }}>YOU &amp; I AUTOS · PRIVATE ADMIN</p>
      <h1 style={{ fontSize: 28, margin: "0 0 8px" }}>Vehicle inventory</h1>
      <p style={{ color: "#666", lineHeight: 1.6 }}>A read-only view of existing vehicle records. Vehicle editing, sales workflows and document management are still being integrated into this shared portal.</p>
    </header>
    {error && <p role="alert" style={{ padding: 14, background: "#fff2f0", color: "#922", borderRadius: 8 }}>{error}</p>}
    <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 10, marginBottom: 22 }}>
      {[[ "Active vehicles", active ],[ "Available", available ],[ "Reserved", reserved ],[ "Sold", sold ]].map(([label,value]) => <div key={String(label)} style={{ border: "1px solid #e5e5e0", borderRadius: 10, padding: 15, background: "#fff" }}><span style={{ color: "#777", fontSize: 12 }}>{label}</span><strong style={{ display: "block", fontSize: 24, marginTop: 5 }}>{value}</strong></div>)}
    </section>
    <div style={{ overflowX: "auto", background: "#fff", border: "1px solid #e5e5e0", borderRadius: 12 }}>
      <table style={{ width: "100%", minWidth: 760, borderCollapse: "collapse", fontSize: 13 }}>
        <thead><tr>{["Vehicle","Year / Type","Condition","Asking price","Purchase cost","Status","Media"].map(label => <th key={label} style={{ textAlign: "left", padding: 13, borderBottom: "1px solid #ddd", color: "#555" }}>{label}</th>)}</tr></thead>
        <tbody>{vehicles.map(v => <tr key={v.id}>
          <td style={{ padding: 13, borderBottom: "1px solid #eee" }}><strong>{v.make} {v.model}</strong>{v.trim && <div style={{ color: "#777" }}>{v.trim}</div>}</td>
          <td style={{ padding: 13, borderBottom: "1px solid #eee" }}>{v.model_year} · {v.vehicle_type}</td>
          <td style={{ padding: 13, borderBottom: "1px solid #eee" }}>{String(v.condition).replaceAll("_"," ")}</td>
          <td style={{ padding: 13, borderBottom: "1px solid #eee" }}>{money(v.price_ngn)}</td>
          <td style={{ padding: 13, borderBottom: "1px solid #eee" }}>{money(v.purchase_cost_ngn)}</td>
          <td style={{ padding: 13, borderBottom: "1px solid #eee" }}>{statusLabel(v.availability)}</td>
          <td style={{ padding: 13, borderBottom: "1px solid #eee" }}>{v.media_count}</td>
        </tr>)}
        {!vehicles.length && !error && <tr><td colSpan={7} style={{ padding: 24, textAlign: "center", color: "#777" }}>No active vehicles are recorded yet.</td></tr>}</tbody>
      </table>
    </div>
    <p style={{ color: "#777", fontSize: 12, lineHeight: 1.6, marginTop: 16 }}>Ownership documents are not displayed on this page. They remain restricted to the Group Owner.</p>
  </main>;
}
