import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
export const runtime="nodejs";
export const dynamic="force-dynamic";

export async function GET() {
  try {
    if(!process.env.DATABASE_URL) return NextResponse.json({projects:[]},{status:503});
    const sql=neon(process.env.DATABASE_URL);
    await sql`CREATE TABLE IF NOT EXISTS public."CreationProject" (
      "id" TEXT PRIMARY KEY,"businessId" TEXT NOT NULL REFERENCES public."Business"("id") ON DELETE CASCADE,
      "title" TEXT NOT NULL,"serviceId" TEXT NOT NULL,"description" TEXT,"location" TEXT,
      "isPublic" BOOLEAN NOT NULL DEFAULT FALSE,"createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),"updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
    const rows=await sql`SELECT p."id",p."title",p."serviceId",p."description",p."location",
      COALESCE(json_agg(json_build_object('id',a."id",'fileName',a."fileName",'contentType',a."contentType")) FILTER (WHERE a."id" IS NOT NULL),'[]'::json) AS "media"
      FROM public."CreationProject" p
      INNER JOIN public."Business" b ON b."id"=p."businessId" AND b."slug"='creation' AND b."isActive"=true
      LEFT JOIN public."BusinessAttachment" a ON a."businessId"=p."businessId" AND a."relatedEntityType"='CreationProject'
        AND a."relatedEntityId"=p."id" AND a."isPublic"=true AND a."category" IN ('image','video')
        AND (a."contentType" LIKE 'image/%' OR a."contentType" LIKE 'video/%')
      WHERE p."isPublic"=true
      GROUP BY p."id" HAVING COUNT(a."id")>0 ORDER BY p."createdAt" DESC LIMIT 50`;
    return NextResponse.json({projects:rows.map((p:any)=>({...p,media:(p.media||[]).map((m:any)=>({...m,url:"/api/public/creation-project-media/"+m.id}))}))},
      {headers:{"Cache-Control":"public, max-age=60, s-maxage=300"}});
  } catch(e) { console.error("Public Creation projects failed",e); return NextResponse.json({error:"Unable to load published projects."},{status:500}); }
}
