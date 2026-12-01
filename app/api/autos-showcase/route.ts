import {NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";

export const dynamic="force-dynamic";
export const runtime="nodejs";

export async function GET(){
 const connectionString=process.env.AUTOS_DATABASE_URL;
 if(!connectionString)return NextResponse.json({url:""},{headers:{"Cache-Control":"no-store"}});
 try{
  const sql=neon(connectionString);
  const rows=await sql`SELECT COALESCE(cs.policies->>'autosShowcaseVideoUrl','') AS url
   FROM public.companies c
   LEFT JOIN public.company_settings cs ON cs.company_id=c.id
   WHERE c.slug='you-and-i-autos' AND c.is_active=true
   LIMIT 1`;
  const value=typeof rows[0]?.url==="string"&&/^https:\/\//i.test(rows[0].url)?rows[0].url:"";
  return NextResponse.json({url:value},{headers:{"Cache-Control":"no-store, max-age=0"}});
 }catch(error){
  console.error("Autos showcase read failed",error);
  return NextResponse.json({url:""},{headers:{"Cache-Control":"no-store"}});
 }
}
