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
  return new S3Client({ region, endpoint, forcePathStyle: true, credentials: { accessKeyId, secretAccessKey } });
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    if (!process.env.DATABASE_URL) return NextResponse.json({ error: "Not found." }, { status: 404 });
    const bucket = process.env.GROUP_UPLOAD_BUCKET || "";
    const client = storageClient();
    if (!bucket || !client) return NextResponse.json({ error: "Not found." }, { status: 404 });
    const { id } = await params;
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      SELECT a."storageKey", a."contentType", a."sizeBytes", a."fileName"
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

    const row = rows[0];
    const total = Number(row.sizeBytes);
    const range = request.headers.get("range");
    let rangeHeader: string | undefined;
    let start = 0;
    let end = total - 1;
    let status = 200;
    if (range) {
      const match = /^bytes=(\\d*)-(\\d*)$/.exec(range.trim());
      if (!match || (!match[1] && !match[2])) return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
      if (!match[1]) {
        const suffix = Number(match[2]);
        if (!Number.isSafeInteger(suffix) || suffix <= 0) return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
        start = Math.max(0, total - suffix);
      } else {
        start = Number(match[1]);
        if (match[2]) end = Math.min(total - 1, Number(match[2]));
      }
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= total || end < start) {
        return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
      }
      rangeHeader = `bytes=${start}-${end}`;
      status = 206;
    }

    const object = await client.send(new GetObjectCommand({ Bucket: bucket, Key: String(row.storageKey), ...(rangeHeader ? { Range: rangeHeader } : {}) }));
    if (!object.Body) return NextResponse.json({ error: "Media unavailable." }, { status: 404 });
    const headers = new Headers({
      "Content-Type": String(row.contentType || "application/octet-stream"),
      "Content-Length": String(object.ContentLength ?? (end - start + 1)),
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=300, s-maxage=300",
      "Accept-Ranges": "bytes"
    });
    if (status === 206) headers.set("Content-Range", `bytes ${start}-${end}/${total}`);
    return new NextResponse(object.Body.transformToWebStream(), { status, headers });
  } catch (error) {
    console.error("Public product media delivery failed", error);
    return NextResponse.json({ error: "Media unavailable." }, { status: 404 });
  }
}
