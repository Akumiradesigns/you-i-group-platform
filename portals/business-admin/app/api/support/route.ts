import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getBusinessAccess } from "@/lib/auth/business-access";
export const dynamic = "force-dynamic";
const db = () => { if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured."); return neon(process.env.DATABASE_URL); };
const clean = (v: unknown, n: number) => typeof v === "string" ? v.trim().slice(0,n) : "";
async function scope() {
  const result = await getBusinessAccess();
  if (!result.ok) return null;
  return { access: result.access, sql: db(), ids: result.access.businesses.map(b => b.id) };
}
export async function GET(request: NextRequest) {
  try {
    const s = await scope();
    if (!s) return NextResponse.json({error:"Not authorised."},{status:403});
    const id = clean(request.nextUrl.searchParams.get("id"),100);
    if (id) {
      const rows = await s.sql\`SELECT c."id",c."subject",c."status",c."createdAt",c."updatedAt",b."name" AS "businessName",b."slug" AS "businessSlug",cu."name" AS "customerName",cu."email" AS "customerEmail",cu."phone" AS "customerPhone",o."reference" AS "orderReference" FROM public."Conversation" c JOIN public."Business" b ON b."id"=c."businessId" LEFT JOIN public."Customer" cu ON cu."id"=c."customerId" LEFT JOIN public."Order" o ON o."id"=c."orderId" WHERE c."id"=\${id} AND c."businessId"=ANY(\${s.ids}::text[]) LIMIT 1\`;
      if (!rows.length) return NextResponse.json({error:"Conversation not found."},{status:404});
      const messages = await s.sql\`SELECT m."id",m."senderType",m."body",m."createdAt",u."name" AS "staffName" FROM public."ChatMessage" m LEFT JOIN public."User" u ON u."id"=m."senderUserId" WHERE m."conversationId"=\${id} ORDER BY m."createdAt" ASC LIMIT 300\`;
      return NextResponse.json({conversation:rows[0],messages},{headers:{"Cache-Control":"no-store"}});
    }
    const rows = await s.sql\`SELECT c."id",c."subject",c."status",c."createdAt",c."updatedAt",b."name" AS "businessName",b."slug" AS "businessSlug",cu."name" AS "customerName",cu."email" AS "customerEmail",cu."phone" AS "customerPhone",last."body" AS "lastMessage",last."createdAt" AS "lastMessageAt" FROM public."Conversation" c JOIN public."Business" b ON b."id"=c."businessId" LEFT JOIN public."Customer" cu ON cu."id"=c."customerId" LEFT JOIN LATERAL (SELECT "body","createdAt" FROM public."ChatMessage" WHERE "conversationId"=c."id" ORDER BY "createdAt" DESC LIMIT 1) last ON true WHERE c."businessId"=ANY(\${s.ids}::text[]) ORDER BY c."updatedAt" DESC LIMIT 150\`;
    return NextResponse.json({conversations:rows,isGroupAdmin:s.access.isGroupAdmin},{headers:{"Cache-Control":"no-store"}});
  } catch(e) { console.error("Support inbox read failed",e); return NextResponse.json({error:"The support inbox could not be loaded."},{status:503}); }
}
export async function POST(request: NextRequest) {
  try {
    const s = await scope(); if (!s) return NextResponse.json({error:"Not authorised."},{status:403});
    const body = await request.json(), id=clean(body.conversationId,100), message=clean(body.message,3000), status=clean(body.status,40);
    const found=await s.sql\`SELECT "id","status" FROM public."Conversation" WHERE "id"=\${id} AND "businessId"=ANY(\${s.ids}::text[]) LIMIT 1\`;
    if (!found.length) return NextResponse.json({error:"Conversation not found."},{status:404});
    if (message) {
      if (found[0].status==="CLOSED") return NextResponse.json({error:"Reopen this conversation before replying."},{status:409});
      const staff=await s.sql\`SELECT "id" FROM public."User" WHERE LOWER("email")=\${s.access.email} AND "isActive"=true LIMIT 1\`;
      await s.sql\`INSERT INTO public."ChatMessage" ("id","conversationId","senderType","senderUserId","body","createdAt") VALUES (\${"chat_"+crypto.randomUUID().replaceAll("-","")},\${id},'STAFF',\${staff[0]?.id ?? null},\${message},NOW())\`;
      await s.sql\`UPDATE public."Conversation" SET "status"='WAITING_FOR_CUSTOMER',"updatedAt"=NOW() WHERE "id"=\${id}\`;
    }
    if (["OPEN","ASSIGNED","WAITING_FOR_CUSTOMER","RESOLVED","CLOSED"].includes(status)) await s.sql\`UPDATE public."Conversation" SET "status"=\${status}::"ConversationStatus","updatedAt"=NOW() WHERE "id"=\${id}\`;
    return NextResponse.json({success:true});
  } catch(e) { console.error("Support inbox update failed",e); return NextResponse.json({error:"Your update could not be saved."},{status:503}); }
}