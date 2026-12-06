import {redirect} from "next/navigation";
import {neon} from "@neondatabase/serverless";
import {auth} from "@/lib/auth/server";
import AutosWorkspace from "./workspace";
import SignOut from "./sign-out";
export const dynamic="force-dynamic";
export default async function Dashboard(){
 const {data}=await auth.getSession();if(!data?.user)redirect("/auth/sign-in");
 const email=data.user.email?.toLowerCase()||"",admins=(process.env.AUTOS_ADMIN_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
 if(!admins.includes(email))return <main style={{maxWidth:650,margin:"10vh auto",padding:24}}><h1>Access not authorised</h1><p>This account has not been approved for the You &amp; I Autos portal.</p></main>;
 let stats={vehicles:0,available:0,reserved:0,sold:0,enquiries:0,newEnquiries:0},error="";
 try{
  if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL missing");
  const sql=neon(process.env.DATABASE_URL);
  const company=await sql`SELECT id FROM public.companies WHERE slug='you-and-i-autos' AND is_active=true LIMIT 1`;
  const id=company.length?String(company[0].id):"";
  const rows=await sql`SELECT COUNT(*) FILTER(WHERE v."isActive")::int AS vehicles,COUNT(*) FILTER(WHERE v."isActive" AND v.availability='AVAILABLE')::int AS available,COUNT(*) FILTER(WHERE v."isActive" AND v.availability='RESERVED')::int AS reserved,COUNT(*) FILTER(WHERE v."isActive" AND v.availability='SOLD')::int AS sold FROM "Vehicle" v WHERE v."businessId"=(SELECT id FROM "Business" WHERE slug='autos' AND "isActive"=true LIMIT 1)`;
  const enq=id?await sql`SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE status='new')::int AS fresh FROM public.enquiries WHERE company_id=${id} AND enquiry_type='vehicle'`:[{total:0,fresh:0}];
  stats={vehicles:Number(rows[0]?.vehicles||0),available:Number(rows[0]?.available||0),reserved:Number(rows[0]?.reserved||0),sold:Number(rows[0]?.sold||0),enquiries:Number(enq[0]?.total||0),newEnquiries:Number(enq[0]?.fresh||0)};
 }catch(e){console.error("Autos admin dashboard read failed",e);error="The dashboard could not connect to the Autos preview database. Check the portal database configuration.";}
 const links=[["/dashboard/customers","Customers"],["/dashboard/sales","Sales & payments"],["/dashboard/vehicle-costs","Sourcing & vehicle costs"],["/dashboard/documents","Documents"],["/dashboard/reports","Business reports"],["/dashboard/finance","Earnings & expenses"],["/dashboard/activity","Activity history"]];
 return <main style={{maxWidth:1200,margin:"0 auto",padding:"28px 18px 60px"}}><header style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:16,flexWrap:"wrap",marginBottom:24}}><div><p style={{fontSize:11,letterSpacing:2,color:"#b91c1c",fontWeight:800,margin:"0 0 7px"}}>PRIVATE BUSINESS PORTAL</p><h1 style={{fontSize:29,margin:0}}>YOU &amp; I AUTOS</h1><p style={{fontSize:13,color:"#777",margin:"7px 0 0"}}>Vehicle inventory · Customers · Sales · Payments · Expenses · Profit</p><nav style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:14}}>{links.map(([href,label])=><a key={href} href={href} style={{display:"inline-block",background:"#b91c1c",color:"#fff",padding:"10px 13px",borderRadius:8,textDecoration:"none",fontWeight:700,fontSize:13}}>{label}</a>)}</nav></div><div style={{textAlign:"right"}}><p style={{fontSize:12,color:"#777",margin:"0 0 8px"}}>{email}</p><SignOut/></div></header>{error&&<p role="alert" style={{background:"#fff0ef",color:"#a32121",padding:14,borderRadius:9}}>{error}</p>}<AutosWorkspace initialStats={stats}/></main>;
}