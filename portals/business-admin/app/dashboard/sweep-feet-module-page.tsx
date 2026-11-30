import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";
import SweepFeetManager from "./sweep-feet-manager";
type Section="services"|"products"|"orders"|"customers"|"inspections";
export const dynamic="force-dynamic";
export default async function SweepFeetModulePage({section}:{section:Section}){
 const {data:session}=await auth.getSession();if(!session?.user)redirect("/auth/sign-in");
 const email=session.user.email?.toLowerCase()||"";
 const allowed=[...(process.env.PORTAL_ADMIN_EMAILS||"").split(","),...(process.env.PORTAL_GROUP_ADMIN_EMAILS||"").split(",")].map(x=>x.trim().toLowerCase()).filter(Boolean);
 if(!allowed.includes(email)||process.env.PORTAL_BUSINESS_SLUG!=="sweep-feet")redirect("/dashboard");
 const title={services:"Service Enquiries",products:"Cleaning Products",orders:"Orders",customers:"Customers",inspections:"Inspections & Scheduling"}[section];
 return <main style={{maxWidth:1120,margin:"0 auto",padding:"30px 18px 60px"}}>
  <a href="/dashboard" style={{color:"#555",fontSize:13,textDecoration:"none"}}>← Back to Sweep Feet dashboard</a>
  <header style={{margin:"22px 0 26px"}}><p style={{color:"#777",letterSpacing:2,fontSize:12,fontWeight:700,marginBottom:8}}>SWEEP FEET CLEANING SERVICES</p><h1 style={{fontSize:30,margin:"0 0 8px"}}>{title}</h1><p style={{color:"#666",margin:0}}>Private cleaning operations workspace.</p></header>
  <nav aria-label="Sweep Feet administration navigation" style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:20}}>{[["Service Enquiries","/dashboard/services"],["All Products","/dashboard/products"],["Chemicals Stock","/dashboard/products?category=Cleaning%20Chemicals"],["Machines Stock","/dashboard/products?category=Cleaning%20Machines"],["Equipment Stock","/dashboard/products?category=Cleaning%20Equipment"],["Orders","/dashboard/orders"],["Customers","/dashboard/customers"],["Inspections","/dashboard/inspections"],["Money & Profit","/dashboard/finance"]].map(([label,href])=><a key={href} href={href} style={{border:"1px solid #ddd",borderRadius:8,padding:"10px 13px",color:"#222",textDecoration:"none",fontSize:13,fontWeight:700,background:"#fff",display:"inline-block"}}>{label} →</a>)}</nav>
  <SweepFeetManager section={section}/>
 </main>;
}