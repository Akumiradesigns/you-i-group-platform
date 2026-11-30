import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import ManagementManager from "./management-manager";
type Section="clients"|"bookings"|"contracts"|"payments";
export const dynamic="force-dynamic";
export default async function ManagementModulePage({section}:{section:Section}){
 const {data:session}=await auth.getSession();if(!session?.user)redirect("/auth/sign-in");
 const email=session.user.email?.toLowerCase()||"";
 const allowed=[...(process.env.PORTAL_ADMIN_EMAILS||"").split(","),...(process.env.PORTAL_GROUP_ADMIN_EMAILS||"").split(",")].map(x=>x.trim().toLowerCase()).filter(Boolean);
 if(!allowed.includes(email)||process.env.PORTAL_BUSINESS_SLUG!=="management")redirect("/dashboard");
 const title=section==="clients"?"Clients & Brands":section==="bookings"?"Bookings & Campaigns":section==="contracts"?"Contracts":"Payments";
 return <main style={{maxWidth:1120,margin:"0 auto",padding:"30px 18px 60px"}}>
  <a href="/dashboard" style={{color:"#555",fontSize:13,textDecoration:"none"}}>← Back to Management dashboard</a>
  <header style={{margin:"22px 0 26px"}}><p style={{color:"#777",letterSpacing:2,fontSize:12,fontWeight:700,marginBottom:8}}>YOU &amp; I MANAGEMENT</p><h1 style={{fontSize:30,margin:"0 0 8px"}}>{title}</h1><p style={{color:"#666",margin:0}}>Private agency workspace for managing business relationships and campaign operations.</p></header>
  <nav style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:20}}>{[["Clients","/dashboard/clients"],["Bookings","/dashboard/bookings"],["Contracts","/dashboard/contracts"],["Payments","/dashboard/payments"]].map(([label,href])=><a key={href} href={href} style={{border:"1px solid #ddd",borderRadius:8,padding:"9px 12px",color:"#222",textDecoration:"none",fontSize:13,background:href==="/dashboard/"+section?"#f1f1ee":"#fff"}}>{label}</a>)}</nav>
  <ManagementManager section={section}/>
 </main>;
}
