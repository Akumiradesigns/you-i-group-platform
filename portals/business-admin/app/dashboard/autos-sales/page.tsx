import { redirect } from "next/navigation";
import Link from "next/link";
import { getBusinessForSlug } from "@/lib/auth/business-access";
import AutosSalesManager from "./sales-manager";
export const dynamic="force-dynamic";
export default async function AutosSalesPage(){
 const access=await getBusinessForSlug("autos");
 if(!access.ok){if(access.status===401)redirect("/auth/sign-in");return <main style={{maxWidth:700,margin:"10vh auto",padding:24}}><h1>Access not authorised</h1><p>{access.error}</p></main>;}
 const canManage=access.business.role!=="STAFF";
 return <main style={{maxWidth:1120,margin:"0 auto",padding:"30px 18px 60px"}}>
  <p><Link href="/dashboard?business=autos" style={{color:"#555"}}>← You &amp; I Autos workspace</Link></p>
  <header style={{margin:"22px 0"}}><p style={{color:"#a32020",letterSpacing:1.5,fontSize:11,fontWeight:800}}>YOU &amp; I AUTOS · PRIVATE ADMIN</p><h1 style={{fontSize:28,margin:"0 0 8px"}}>Sales &amp; payment tracking</h1><p style={{color:"#666",lineHeight:1.6}}>Record vehicle sales, customer deposits and instalments. Outstanding balances are calculated from recorded receipts. {canManage?"":"Staff access is read-only."}</p></header>
  <AutosSalesManager canManage={canManage}/>
 </main>;
}
