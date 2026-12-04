import Link from "next/link";
import { redirect } from "next/navigation";
import { getBusinessAccess } from "@/lib/auth/business-access";
import FinanceLedger from "./finance-ledger";

export const dynamic = "force-dynamic";
export default async function FinanceLedgerPage({ searchParams }: { searchParams: Promise<{ business?: string }> }) {
  const access = await getBusinessAccess();
  if (!access.ok) {
    if (access.status === 401) redirect("/auth/sign-in");
    return <main style={{maxWidth:760,margin:"10vh auto",padding:24}}><h1>Access not authorised</h1><p>{access.error}</p></main>;
  }
  const { business: slug } = await searchParams;
  if (!slug) return <main style={{maxWidth:900,margin:"0 auto",padding:24}}><Link href="/dashboard">← Dashboard</Link><h1>Business finance ledger</h1><p>Select the business whose financial records you want to manage.</p><div style={{display:"grid",gap:10}}>{access.access.businesses.map(b=><Link key={b.id} href={"/dashboard/ledger?business="+encodeURIComponent(b.slug)} style={{padding:16,border:"1px solid #ddd",borderRadius:10,color:"#222",textDecoration:"none"}}><strong>{b.name}</strong><span style={{display:"block",fontSize:13,color:"#666",marginTop:4}}>{b.role.replace("_"," ")}</span></Link>)}</div></main>;
  const business = access.access.businesses.find(b=>b.slug===slug);
  if (!business) return <main style={{maxWidth:760,margin:"10vh auto",padding:24}}><h1>Business access denied</h1><p>This account is not authorised to view that business ledger.</p><Link href="/dashboard">Return to dashboard</Link></main>;
  return <FinanceLedger business={business} />;
}
