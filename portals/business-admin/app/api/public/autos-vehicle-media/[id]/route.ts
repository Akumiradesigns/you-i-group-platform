import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const publicHeaders = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Cache-Control": "no-store" };
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
function storage() {
  const endpoint=process.env.GROUP_UPLOAD_ENDPOINT||process.env.AWS_ENDPOINT_URL_S3||"";
  const bucket=process.env.GROUP_UPLOAD_BUCKET||"";
  const region=process.env.GROUP_UPLOAD_REGION||process.env.AWS_REGION||"";
  const accessKeyId=process.env.GROUP_UPLOAD_ACCESS_KEY_ID||process.env.AWS_ACCESS_KEY_ID||"";
  const secretAccessKey=process.env.GROUP_UPLOAD_SECRET_ACCESS_KEY||process.env.AWS_SECRET_ACCESS_KEY||"";
  if(!endpoint||!bucket||!region||!accessKeyId||!secretAccessKey)return null;
  return {bucket,client:new S3Client({region,endpoint,forcePathStyle:true,credentials:{accessKeyId,secretAccessKey}})};
}
export async function OPTIONS() { return new NextResponse(null, { status: 204, headers: publicHeaders }); }
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
  try {
    const {id}=await params;
    if(!/^[a-f0-9-]{30,40}$/i.test(id))return NextResponse.json({error:"Media not found."},{status:404,headers:publicHeaders});
    if(!process.env.DATABASE_URL)return NextResponse.json({error:"Media unavailable."},{status:503,headers:publicHeaders});
    const sql=neon(process.env.DATABASE_URL);
    const rows=await sql`
      SELECT a."storageKey",a."contentType"
      FROM public."BusinessAttachment" a
      INNER JOIN public."Business" b ON b."id"=a."businessId" AND b."slug"='autos'
      WHERE a."id"=${id}
        AND a."category" IN ('image','video')
        AND a."isPublic"=TRUE
        AND (
          a."relatedEntityType"='Vehicle'
          OR (a."relatedEntityType"='AutosGallery' AND a."relatedEntityId" IN ('brand-new-preorder','foreign-used','nigerian-used','full-car-collection','auto-film-collection'))
        )
      LIMIT 1
    `;
    if(!rows.length)return NextResponse.json({error:"Media not found."},{status:404,headers:publicHeaders});
    const bucket=storage();if(!bucket)return NextResponse.json({error:"Media storage unavailable."},{status:503,headers:publicHeaders});
    const url=await getSignedUrl(bucket.client,new GetObjectCommand({Bucket:bucket.bucket,Key:String(rows[0].storageKey)}),{expiresIn:300});
    return NextResponse.redirect(url,{status:302,headers:{...publicHeaders,"Cache-Control":"public, max-age=60, stale-while-revalidate=120"}});
  } catch(error) {
    console.error("Public Autos media request failed",error);
    return NextResponse.json({error:"Media unavailable."},{status:503,headers:publicHeaders});
  }
}
