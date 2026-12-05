import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function storageClient() {
  const endpoint = process.env.GROUP_UPLOAD_ENDPOINT || process.env.AWS_ENDPOINT_URL_S3 || "";
  const region = process.env.GROUP_UPLOAD_REGION || process.env.AWS_REGION || "";
  const accessKeyId = process.env.GROUP_UPLOAD_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID || "";
  const secretAccessKey = process.env.GROUP_UPLOAD_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY || "";
  if (!endpoint || !region || !accessKeyId || !secretAccessKey) return null;
  return new S3Client({ region, endpoint, forcePathStyle: true, credentials: { accessKeyId, secretAccessKey } });
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!process.env.DATABASE_URL) return NextResponse.json({ error: "Not found." }, { status: 404 });
    const bucket = process.env.GROUP_UPLOAD_BUCKET || "";
    const client = storageClient();
    if (!bucket || !client) return NextResponse.json({ error: "Not found." }, { status: 404 });
    const { id } = await params;
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      SELECT a."storageKey", a."contentType"
      FROM public."BusinessAttachment" a
      INNER JOIN public."Product" p ON p."id"=a."relatedEntityId" AND p."businessId"=a."businessId"
      INNER JOIN public."Business" b ON b."id"=p."businessId"
      WHERE a."id"=${id} AND a."relatedEntityType"='Product'
        AND a."category" IN ('image','video')
        AND (a."contentType" LIKE 'image/%' OR a."contentType" LIKE 'video/%')
        AND p."isActive"=true AND b."isActive"=true
      LIMIT 1
    `;
    if (!rows.length) return NextResponse.json({ error: "Not found." }, { status: 404 });

    // Redirect the browser to a short-lived, signed object URL. The object
    // store handles image delivery and byte-range requests for video itself.
    const signedUrl = await getSignedUrl(
      client,
      new GetObjectCommand({
        Bucket: bucket,
        Key: String(rows[0].storageKey),
        ResponseContentType: String(rows[0].contentType || "application/octet-stream"),
        ResponseContentDisposition: "inline"
      }),
      { expiresIn: 3600 }
    );
    return NextResponse.redirect(signedUrl, {
      status: 302,
      headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }
    });
  } catch (error) {
    console.error("Public product media signing failed", error);
    return NextResponse.json({ error: "Media unavailable." }, { status: 404 });
  }
}
