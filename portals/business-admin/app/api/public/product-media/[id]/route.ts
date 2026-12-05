import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function storageClient() {
  const endpoint = process.env.GROUP_UPLOAD_ENDPOINT || process.env.AWS_ENDPOINT_URL_S3 || "";
  const region = process.env.GROUP_UPLOAD_REGION || process.env.AWS_REGION || "";
  const accessKeyId = process.env.GROUP_UPLOAD_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID || "";
  const secretAccessKey = process.env.GROUP_UPLOAD_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY || "";
  if (!endpoint || !region || !accessKeyId || !secretAccessKey) return null;
  return new S3Client({ region, endpoint: endpoint.replace(/\/$/, ""), forcePathStyle: true, credentials: { accessKeyId, secretAccessKey } });
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!process.env.DATABASE_URL) return NextResponse.json({ error: "Media database is not configured." }, { status: 503 });
    const bucket = process.env.GROUP_UPLOAD_BUCKET || "";
    const client = storageClient();
    if (!bucket || !client) return NextResponse.json({ error: "Media storage is not configured." }, { status: 503 });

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
    if (!rows.length) return NextResponse.json({ error: "Published product media not found." }, { status: 404 });

    // Proxy bytes through this public route instead of redirecting browsers to
    // a signed object-store URL. This keeps private storage endpoints private
    // and makes image/video delivery independent of browser access to S3.
    const range = request.headers.get("range") || undefined;
    const object = await client.send(new GetObjectCommand({
      Bucket: bucket,
      Key: String(rows[0].storageKey),
      ...(range ? { Range: range } : {})
    }));
    if (!object.Body) return NextResponse.json({ error: "Stored media has no content." }, { status: 502 });

    const headers = new Headers({
      "Content-Type": String(rows[0].contentType || object.ContentType || "application/octet-stream"),
      "Cache-Control": "public, max-age=300, s-maxage=3600",
      "X-Content-Type-Options": "nosniff",
      "Accept-Ranges": "bytes",
      "Content-Disposition": "inline"
    });
    if (object.ContentLength !== undefined) headers.set("Content-Length", String(object.ContentLength));
    if (object.ContentRange) headers.set("Content-Range", object.ContentRange);
    return new Response(object.Body.transformToWebStream(), {
      status: object.ContentRange ? 206 : 200,
      headers
    });
  } catch (error) {
    console.error("Public product media proxy failed", error);
    return NextResponse.json({ error: "Stored product media could not be delivered." }, { status: 502 });
  }
}
