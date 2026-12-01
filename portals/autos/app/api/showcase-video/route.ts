import {NextRequest,NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {auth} from "@/lib/auth/server";
export const dynamic="force-dynamic";
async function database(){
 if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL missing");
 const sql=neon(process.env.DATABASE_URL);
 const rows=await sql`SELECT id FROM public.companies WHERE slug='you-and-i-autos' AND is_active=true LIMIT 1`;
 if(!rows.length)throw new Error("Autos company is not provisioned");
 return {sql,companyId:String(rows[0].id)};
}
export async function GET(){
 try{
  const {sql,companyId}=await database();
  const rows=await sql`SELECT COALESCE(policies->>'autosShowcaseVideoUrl','') AS url FROM public.company_settings WHERE company_id=${companyId} LIMIT 1`;
  return NextResponse.json({url:rows[0]?.url||""},{headers:{"Cache-Control":"no-store, max-age=0"}});
 }catch(e){console.error("Autos showcase GET",e);return NextResponse.json({url:""},{headers:{"Cache-Control":"no-store"} });}
}
export async function PUT(req:NextRequest){
 try{
  const {data}=await auth.getSession(),email=data?.user?.email?.toLowerCase()||"",admins=(process.env.AUTOS_ADMIN_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
  if(!email||!admins.includes(email))return NextResponse.json({error:"Not authorised"},{status:403});
  const body=await req.json(),url=String(body.url||"").trim();
  if(url&&!/^https:\/\//i.test(url))return NextResponse.json({error:"Use a secure HTTPS video URL."},{status:400});
  const {sql,companyId}=await database();
  await sql`INSERT INTO public.company_settings(company_id,policies,updated_at) VALUES(${companyId},jsonb_build_object('autosShowcaseVideoUrl',${url}),now()) ON CONFLICT(company_id) DO UPDATE SET policies=COALESCE(public.company_settings.policies,'{}'::jsonb)||jsonb_build_object('autosShowcaseVideoUrl',${url}),updated_at=now()`;
  return NextResponse.json({success:true,url});
 }catch(e){console.error("Autos showcase PUT",e);return NextResponse.json({error:e instanceof Error?e.message:"Could not save the showcase video."},{status:500});}
}