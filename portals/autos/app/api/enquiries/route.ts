import {NextRequest,NextResponse} from "next/server";
import {neon} from "@neondatabase/serverless";
import {auth} from "@/lib/auth/server";
export const dynamic="force-dynamic";
async function ctx(){
 const {data}=await auth.getSession(),email=data?.user?.email?.toLowerCase()||"",admins=(process.env.AUTOS_ADMIN_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
 if(!email||!admins.includes(email))return null;if(!process.env.DATABASE_URL)throw new Error("DATABASE_URL missing");
 const sql=neon(process.env.DATABASE_URL),rows=await sql\`SELECT id FROM public.companies WHERE slug='you-and-i-autos' AND is_active=true LIMIT 1\`;
 if(!rows.length)throw new Error("Autos company is not provisioned");return {sql,companyId:String(rows[0].id)};
}
export async function GET(){
 try{const c=await ctx();if(!c)return NextResponse.json({error:"Not authorised"},{status:403});
 const rows=await c.sql\`SELECT id,customer_name,phone,email,enquiry_type,details,location,budget,status,created_at FROM public.enquiries WHERE company_id=\${c.companyId} AND enquiry_type='vehicle' ORDER BY created_at DESC LIMIT 250\`;
 return NextResponse.json({enquiries:rows.map((x:any)=>({...x,budget:x.budget===null?null:Number(x.budget)}))});
 }catch(e){console.error("Autos enquiries GET",e);return NextResponse.json({error:"Could not load vehicle enquiries."},{status:500});}
}
export async function PATCH(req:NextRequest){
 try{const c=await ctx();if(!c)return NextResponse.json({error:"Not authorised"},{status:403});const b=await req.json(),id=String(b.id||""),status=String(b.status||"");
 if(!id||!["new","qualified","contacted","proposal_sent","converted","closed"].includes(status))return NextResponse.json({error:"Invalid enquiry update."},{status:400});
 const rows=await c.sql\`UPDATE public.enquiries SET status=\${status},updated_at=now() WHERE id=\${id} AND company_id=\${c.companyId} AND enquiry_type='vehicle' RETURNING id\`;
 if(!rows.length)return NextResponse.json({error:"Enquiry not found."},{status:404});return NextResponse.json({success:true});
 }catch(e){console.error("Autos enquiries PATCH",e);return NextResponse.json({error:"Could not update enquiry."},{status:500});}
}