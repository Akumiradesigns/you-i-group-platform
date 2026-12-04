import Link from "next/link";
import { redirect } from "next/navigation";
import { getBusinessAccess } from "@/lib/auth/business-access";
import InventoryLedger from "./inventory-ledger";

export const dynamic = "force-dynamic";

export default async function InventoryPage({ searchParams }: { searchParams: Promise<{ business?: string }> }) {
  const result = await getBusinessAccess();
  if (!result.ok) {
    if (result.status === 401) redirect("/auth/sign-in");
    return <main style={{maxWidth:700,margin:"10vh auto",padding:24}}><h1>Access not authorised</h1><p>{result.error}</p></main>;
  }
  const params = await searchParams;
  const requested = (params.business || "").trim();
  const business = requested
    ? result.access.businesses.find((item) => item.slug === requested)
    : result.access.businesses.length === 1 ? result.access.businesses[0] : null;
  if (requested && !business) return <main style={{maxWidth:700,margin:"10vh auto",padding:24}}><h1>Business access denied</h1><p>This account cannot access that inventory.</p><Link href="/dashboard">Return to dashboard</Link></main>;
  if (!business) return <main style={{maxWidth:850,margin:"0 auto",padding:24}}><Link href="/dashboard">← Dashboard</Link><h1>Inventory & stock control</h1><p>Select the business inventory you want to manage.</p><div style={{display:"grid",gap:10}}>{result.access.businesses.map((item)=><Link key={item.id} href={"/dashboard/inventory?business="+encodeURIComponent(item.slug)} style={{padding:16,border:"1px solid #ddd",borderRadius:10,color:"#222",textDecoration:"none"}}><strong>{item.name}</strong></Link>)}</div></main>;
  return <InventoryLedger business={business} />;
}
