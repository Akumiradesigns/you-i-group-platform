import { redirect } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { auth } from "@/lib/auth/server";
import TalentManager from "./talent-manager";

export const dynamic = "force-dynamic";
export default async function TalentPage() {
  const { data: session } = await auth.getSession();
  if (!session?.user) redirect("/auth/sign-in");
  const email = session.user.email?.toLowerCase() || "";
  const allowed = [
    ...(process.env.PORTAL_ADMIN_EMAILS || "").split(","),
    ...(process.env.PORTAL_GROUP_ADMIN_EMAILS || "").split(",")
  ].map(value => value.trim().toLowerCase()).filter(Boolean);
  if (!allowed.includes(email) || process.env.PORTAL_BUSINESS_SLUG !== "management") redirect("/dashboard");
  const sql = neon(process.env.DATABASE_URL!);
  const business = await sql`SELECT "id" FROM public."Business" WHERE "slug"='management' AND "isActive"=true LIMIT 1`;
  if (!business.length) redirect("/dashboard");
  const talents = await sql`SELECT "id","displayName","legalName","talentCategory","email","phone","instagram","tiktok","facebook","snapchat","representationType","status","startDate","endDate","notes" FROM public."ManagementTalent" WHERE "businessId"=${String(business[0].id)} ORDER BY "updatedAt" DESC`;
  return <main style={{maxWidth:1120,margin:"0 auto",padding:"30px 18px 60px"}}>
    <a href="/dashboard" style={{color:"#555",fontSize:13,textDecoration:"none"}}>← Back to Management dashboard</a>
    <header style={{margin:"22px 0 26px"}}><p style={{color:"#777",letterSpacing:2,fontSize:12,fontWeight:700,marginBottom:8}}>YOU &amp; I MANAGEMENT</p><h1 style={{fontSize:30,margin:"0 0 8px"}}>Talent &amp; Representation</h1><p style={{color:"#666",margin:0}}>A private directory for represented talent, creator details and management records.</p></header>
    <TalentManager initialTalents={talents.map((row:any)=>({...row,startDate:row.startDate?.toISOString?.()||null,endDate:row.endDate?.toISOString?.()||null}))}/>
  </main>;
}
