import { redirect } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { auth } from "@/lib/auth/server";
import SignOutButton from "./sign-out-button";

export const dynamic = "force-dynamic";
const config: Record<string,{name:string;descriptor:string;stats:[string,keyof Stats][];modules:[string,string][]}> = {
  management:{name:"YOU & I MANAGEMENT",descriptor:"Talent · PR · Marketing · Branding · Digital Media",stats:[["Enquiries","service_requests"],["Clients","customers"],["Orders / payments","orders"],["Conversations","conversations"]],modules:[["Talent & Representation","Talent profiles, representation details and creator records."],["Clients & Brands","Brand accounts, contacts and relationship records."],["Bookings & Campaigns","Booking requests, campaign schedules and deliverables."],["Contracts & Payments","Agreement records, payment tracking and campaign settlements."]]},
  "sweep-feet":{name:"SWEEP FEET CLEANING SERVICES",descriptor:"Residential · Commercial · Deep Cleaning · Chair Washing · Fumigation",stats:[["Service enquiries","service_requests"],["Cleaning products","products"],["Orders","orders"],["Customers","customers"]],modules:[["Service Enquiries","Residential, commercial, deep-cleaning, chair-washing and fumigation requests."],["Cleaning Products","Product catalogue, pricing and stock overview."],["Orders & Customers","Customer orders, contact details and fulfilment records."],["Inspections & Scheduling","Site inspections, service dates and job progress."],["Cleaning Chemicals Stock","Manage chemical products and quantities."],["Cleaning Machines Stock","Manage machines and quantities."],["Cleaning Equipment Stock","Manage equipment and quantities."],["Money & Profit","Record client payments, business expenses and monthly profit."]]},
  autos:{name:"YOU & I AUTOS",descriptor:"Vehicle Sourcing · Vehicle Supply · Rental",stats:[["Vehicles","vehicles"],["Vehicle enquiries","service_requests"],["Sales / orders","orders"],["Customers","customers"]],modules:[["Vehicle Inventory","Vehicle listings, specifications, prices and availability."],["Vehicle Enquiries","Customer requests for sourcing, supply and rental."],["Sales & Orders","Sales records, customer orders and payment status."],["Customers","Customer enquiries and follow-up records."]]},
  structural:{name:"STRUCTURAL",descriptor:"Civil Engineering · Construction · Project Delivery",stats:[["Project enquiries","service_requests"],["Project updates","project_updates"],["Customers","customers"],["Conversations","conversations"]],modules:[["Project Enquiries","New project requests and client requirements."],["Inspections & Quotations","Site assessment, inspection notes and quotation stages."],["Project Tracking","Project milestones, progress updates and delivery records."],["Clients & Support","Client records and project-related conversations."]]}
};
type Stats={service_requests:number;orders:number;customers:number;conversations:number;products:number;vehicles:number;project_updates:number};
const zero:Stats={service_requests:0,orders:0,customers:0,conversations:0,products:0,vehicles:0,project_updates:0};
export default async function DashboardPage(){
  const {data:session}=await auth.getSession(); if(!session?.user) redirect("/auth/sign-in");
  const email=session.user.email?.toLowerCase()||"";
  const admins=(process.env.PORTAL_ADMIN_EMAILS||"").split(",").map(v=>v.trim().toLowerCase()).filter(Boolean);
  const groupAdmins=(process.env.PORTAL_GROUP_ADMIN_EMAILS||"").split(",").map(v=>v.trim().toLowerCase()).filter(Boolean);
  if(!admins.includes(email)&&!groupAdmins.includes(email)) return <main style={{maxWidth:680,margin:"10vh auto",padding:24}}><h1>Access not authorised</h1><p>This account has not been granted permission to this business portal.</p></main>;
  const slug=process.env.PORTAL_BUSINESS_SLUG||""; const business=config[slug];
  if(!business) return <main style={{maxWidth:680,margin:"10vh auto",padding:24}}><h1>Portal configuration required</h1><p>Set PORTAL_BUSINESS_SLUG to management, sweep-feet, autos or structural.</p></main>;
  let stats=zero; let databaseError="";
  try { if(!process.env.DATABASE_URL) throw new Error("DATABASE_URL is missing."); const sql=neon(process.env.DATABASE_URL);
    const found=await sql`SELECT "id" FROM public."Business" WHERE "slug" = ${slug} AND "isActive" = true LIMIT 1`;
    if(!found.length) throw new Error("Business is not provisioned."); const id=String(found[0].id);
    const rows=await sql`SELECT
      (SELECT COUNT(*)::int FROM public."ServiceRequest" WHERE "businessId"=${id}) AS service_requests,
      (SELECT COUNT(*)::int FROM public."Order" WHERE "businessId"=${id}) AS orders,
      (SELECT COUNT(DISTINCT c."id")::int FROM public."Customer" c WHERE EXISTS (SELECT 1 FROM public."Order" o WHERE o."customerId"=c."id" AND o."businessId"=${id}) OR EXISTS (SELECT 1 FROM public."ServiceRequest" s WHERE s."customerId"=c."id" AND s."businessId"=${id})) AS customers,
      (SELECT COUNT(*)::int FROM public."Conversation" WHERE "businessId"=${id}) AS conversations,
      (SELECT COUNT(*)::int FROM public."Product" WHERE "businessId"=${id} AND "isActive"=true) AS products,
      (SELECT COUNT(*)::int FROM public."Vehicle" WHERE "businessId"=${id} AND "isActive"=true) AS vehicles,
      (SELECT COUNT(*)::int FROM public."ProjectUpdate" pu JOIN public."ServiceRequest" sr ON sr."id"=pu."serviceRequestId" WHERE sr."businessId"=${id}) AS project_updates`;
    if(rows[0]) stats=Object.fromEntries(Object.entries(rows[0]).map(([k,v])=>[k,Number(v||0)])) as Stats;
  } catch(error){console.error("Business portal dashboard query failed",error);databaseError="Business activity could not be loaded. Confirm the database connection and that this business is provisioned."}
  return <main style={{maxWidth:1120,margin:"0 auto",padding:"36px 18px 60px"}}>
    <header style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:16,flexWrap:"wrap",marginBottom:28}}><div><p style={{color:"#777",letterSpacing:2,fontSize:12,fontWeight:700,marginBottom:8}}>PRIVATE ADMINISTRATION</p><h1 style={{margin:0,fontSize:30}}>{business.name}</h1><p style={{color:"#666",marginBottom:0}}>{business.descriptor} · Signed in as {email}</p></div><SignOutButton/></header>
    <section style={{marginBottom:26}}><h2 style={{fontSize:20,marginBottom:14}}>Business overview</h2><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(170px,1fr))",gap:12}}>{business.stats.map(([label,key])=><div key={key} style={{background:"#fff",border:"1px solid #e7e7e2",borderRadius:12,padding:16}}><span style={{color:"#777",fontSize:13}}>{label}</span><strong style={{display:"block",fontSize:26,marginTop:6}}>{stats[key]}</strong></div>)}</div></section>
    {databaseError&&<p role="alert" style={{color:"#a32121",background:"#fff",padding:16,borderRadius:10}}>{databaseError}</p>}
    <section><h2 style={{fontSize:20,marginBottom:14}}>Administration areas</h2><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:12}}>{business.modules.map(([name,desc])=><article key={name} style={{background:"#fff",border:"1px solid #e7e7e2",borderRadius:12,padding:18}}>{((slug==="management"&&["Talent & Representation","Clients & Brands","Bookings & Campaigns","Contracts & Payments"].includes(name))||(slug==="sweep-feet"&&["Service Enquiries","Cleaning Products","Orders & Customers","Inspections & Scheduling"].includes(name)))?<a href={slug==="management"?(name==="Talent & Representation"?"/dashboard/talent":name==="Clients & Brands"?"/dashboard/clients":name==="Bookings & Campaigns"?"/dashboard/bookings":"/dashboard/contracts"):(name==="Service Enquiries"?"/dashboard/services":name==="Cleaning Products"?"/dashboard/products":name==="Orders & Customers"?"/dashboard/orders":"/dashboard/inspections")} style={{color:"inherit",textDecoration:"none",display:"block"}}><h3 style={{margin:"0 0 8px",fontSize:16}}>{name}</h3><p style={{margin:0,color:"#686860",fontSize:13,lineHeight:1.5}}>{desc}</p><p style={{margin:"12px 0 0",fontSize:12,fontWeight:700}}>Open module →</p></a>:<><h3 style={{margin:"0 0 8px",fontSize:16}}>{name}</h3><p style={{margin:0,color:"#686860",fontSize:13,lineHeight:1.5}}>{desc}</p></>}</article>)}</div></section>
    <p style={{color:"#777",fontSize:12,marginTop:24,lineHeight:1.6}}>This workspace is restricted to authorised {business.name} administrators. Dashboard data is scoped to the configured business on the server. Business records and operational workflows are managed through the linked administration modules.</p>
    <p style={{marginTop:18}}><a href="https://you-i-group-platform.netlify.app/" style={{color:"#333"}}>Group Home</a></p>
  </main>;
}
