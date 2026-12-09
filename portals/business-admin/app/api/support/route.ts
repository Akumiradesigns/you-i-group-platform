import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { auth } from "@/lib/auth/server";

export const dynamic = "force-dynamic";
const sql = () => { if(!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured"); return neon(process.env.DATABASE_URL); };
const clean=(v:unknown,n:number)=>typeof v==="string"?v.trim().slice(0,n):"";
async function scope(){
  const {data:session}=await auth.getSession(); const email=session?.user?.email?.toLowerCase()||"";
  if(!email) return null;
  const admins=(process.env.PORTAL_ADMIN_EMAILS||"").split(",").map(v=>v.trim().toLowerCase()).filter(Boolean);
  const group=(process.env.PORTAL_GROUP_ADMIN_EMAILS||"").split(",").map(v=>v.trim().toLowerCase()).filter(Boolean);
  const isGroup=group.includes(email); if(!isGroup&&!admins.includes(email)) return null;
  const db=sql(); const slug=process.env.PORTAL_BUSINESS_SLUG||"";
  const businesses=isGroup
    ? await db`SELECT "id","slug","name" FROM public."Business" WHERE "isActive"=true ORDER BY "name"`
    : await db`SELECT "id","slug","name" FROM public."Business" WHERE "slug"=${slug} AND "isActive"=true`;
  if(!businesses.length) return null;
  return {db,email,isGroup,businesses};
}
export async function GET(request:NextRequest){
  try{
    const s=await scope(); if(!s)return NextResponse.json({error:"Not authorised."},{status:403});
    const id=clean(request.nextUrl.searchParams.get("id"),100);
    if(id){
      const allowed=s.businesses.map((b:any)=>String(b.id));
      const rows=await s.db`SELECT c."id",c."subject",c."status",c."createdAt",c."updatedAt",b."name" AS "businessName",b."slug" AS "businessSlug",cu."name" AS "customerName",cu."email" AS "customerEmail",cu."phone" AS "customerPhone",o."reference" AS "orderReference"
        FROM public."Conversation" c JOIN public."Business" b ON b."id"=c."businessId" LEFT JOIN public."Customer" cu ON cu."id"=c."customerId" LEFT JOIN public."Order" o ON o."id"=c."orderId"
        WHERE c."id"=${id} AND c."businessId"=ANY(${allowed}::text[]) LIMIT 1`;
      if(!rows.length)return NextResponse.json({error:"Conversation not found."},{status:404});
      const messages=await s.db`SELECT m."id",m."senderType",m."body",m."createdAt",u."name" AS "staffName" FROM public."ChatMessage" m LEFT JOIN public."User" u ON u."id"=m."senderUserId" WHERE m."conversationId"=${id} ORDER BY m."createdAt" ASC LIMIT 300`;
      return NextResponse.json({conversation:rows[0],messages},{headers:{"Cache-Control":"no-store"}});
    }
    const ids=s.businesses.map((b:any)=>String(b.id));
    const rows=await s.db`SELECT c."id",c."subject",c."status",c."createdAt",c."updatedAt",b."name" AS "businessName",b."slug" AS "businessSlug",cu."name" AS "customerName",cu."email" AS "customerEmail",cu."phone" AS "customerPhone",o."reference" AS "orderReference",last."body" AS "lastMessage",last."createdAt" AS "lastMessageAt"
      FROM public."Conversation" c JOIN public."Business" b ON b."id"=c."businessId" LEFT JOIN public."Customer" cu ON cu."id"=c."customerId" LEFT JOIN public."Order" o ON o."id"=c."orderId"
      LEFT JOIN LATERAL (SELECT "body","createdAt" FROM public."ChatMessage" WHERE "conversationId"=c."id" ORDER BY "createdAt" DESC LIMIT 1) last ON true
      WHERE c."businessId"=ANY(${ids}::text[]) ORDER BY c."updatedAt" DESC LIMIT 100`;
    return NextResponse.json({businesses:s.businesses,conversations:rows,isGroupAdmin:s.isGroup},{headers:{"Cache-Control":"no-store"}});
  }catch(error){console.error("Support inbox read failed",error);return NextResponse.json({error:"The support inbox could not be loaded."},{status:503});}
}
export async function POST(request:NextRequest){
  try{
    const s=await scope(); if(!s)return NextResponse.json({error:"Not authorised."},{status:403});
    const body=await request.json(); const id=clean(body.conversationId,100); const message=clean(body.message,3000); const status=clean(body.status,40);
    const ids=s.businesses.map((b:any)=>String(b.id));
    const conversation=await s.db`SELECT "id","status" FROM public."Conversation" WHERE "id"=${id} AND "businessId"=ANY(${ids}::text[]) LIMIT 1`;
    if(!conversation.length)return NextResponse.json({error:"Conversation not found."},{status:404});
    if(message){
      await s.db`INSERT INTO public."ChatMessage" ("id","conversationId","senderType","body","createdAt") VALUES (${"chat_"+randomBytes(16).toString("hex")},${id},'STAFF',${message},NOW())`;
      await s.db`UPDATE public."Conversation" SET "status"='WAITING_FOR_CUSTOMER',"updatedAt"=NOW() WHERE "id"=${id}`;
    }
    if(["OPEN","ASSIGNED","WAITING_FOR_CUSTOMER","RESOLVED","CLOSED"].includes(status)){
      await s.db`UPDATE public."Conversation" SET "status"=${status}::"ConversationStatus","updatedAt"=NOW() WHERE "id"=${id}`;
    }
    return NextResponse.json({success:true});
  }catch(error){console.error("Support inbox update failed",error);return NextResponse.json({error:"Your update could not be saved."},{status:503});}
}
