import { redirect } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { auth } from "@/lib/auth/server";
import VehicleManager from "./vehicle-manager";
export const dynamic = "force-dynamic";
export default async function VehiclesPage(){
 const {data}=await auth.getSession();if(!data?.user)redirect("/auth/sign-in");
 const email=data.user.email?.toLowerCase()||"",admins=(process.env.PORTAL_ADMIN_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()),group=(process.env.PORTAL_GROUP_ADMIN_EMAILS||"").split(",").map(x=>x.trim().toLowerCase());
 if((!admins.includes(email)&&!group.includes(email))||process.env.PORTAL_BUSINESS_SLUG!=="autos")return <main style={{maxWidth:650,margin:"10vh auto",padding:24}}><h1>Access not authorised</h1><p>This account is not authorised for You &amp; I Autos.</p></main>;
 let vehicles:any[]=[],error="";
 try{
  if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL missing");
  const sql=neon(process.env.DATABASE_URL),business=await sql\`SELECT "id" FROM public."Business" WHERE "slug"='autos' AND "isActive"=true LIMIT 1\`;
  if(!business.length)throw new Error("Autos business missing");
  const rows=await sql\`SELECT v."id",v."make",v."model",v."year",v."trim",v."vehicleType",v."mileageKm",v."condition",v."priceKobo",v."description",v."transmission",v."fuelType",v."exteriorColor",v."availability",v."isActive",COALESCE((SELECT json_agg(json_build_object('id',i."id",'url',i."url") ORDER BY i."sortOrder") FROM public."VehicleImage" i WHERE i."vehicleId"=v."id"),'[]'::json) AS images FROM public."Vehicle" v WHERE v."businessId"=\${String(business[0].id)} ORDER BY v."createdAt" DESC\`;
  vehicles=rows.map((v:any)=>({...v,priceNaira:Number(v.priceKobo)/100,images:Array.isArray(v.images)?v.images:[]}));
 }catch(e){console.error("Autos inventory page error",e);error="Vehicle inventory could not load. Check that the Autos database is provisioned and connected.";}
 return <main style={{maxWidth:1160,margin:"0 auto",padding:"30px 18px 60px"}}><header style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:15,flexWrap:"wrap",marginBottom:18}}><div><p style={{fontSize:11,letterSpacing:2,fontWeight:700,color:"#b91c1c",margin:"0 0 7px"}}>YOU &amp; I AUTOS · PRIVATE ADMIN</p><h1 style={{fontSize:28,margin:0}}>Vehicle inventory</h1><p style={{fontSize:13,color:"#777",margin:"7px 0 0"}}>Manage vehicle listings displayed to customers.</p></div><a href="/dashboard" style={{color:"#333",fontWeight:700,fontSize:13}}>← Dashboard</a></header>{error?<p role="alert" style={{background:"#fff0ef",color:"#a32121",padding:16,borderRadius:10}}>{error}</p>:<VehicleManager initialVehicles={vehicles}/>}</main>;
}
