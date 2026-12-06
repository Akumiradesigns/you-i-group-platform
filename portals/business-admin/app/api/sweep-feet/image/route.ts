import { NextResponse } from "next/server";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const key = new URL(request.url).searchParams.get("key") || "";
    // Only product image objects are exposed; service documents and other uploads remain private.
    if (!/^businesses\/[A-Za-z0-9_-]+\/products\/[A-Za-z0-9._-]+$/.test(key)) {
      return NextResponse.json({ error: "Invalid image key." }, { status: 400 });
    }
    const bucket = process.env.SWEEP_FEET_IMAGE_BUCKET || process.env.GROUP_UPLOAD_BUCKET;
    const endpoint = process.env.GROUP_UPLOAD_ENDPOINT || process.env.AWS_ENDPOINT_URL_S3;
    const region = process.env.GROUP_UPLOAD_REGION || process.env.AWS_REGION;
    const accessKeyId = process.env.GROUP_UPLOAD_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID;
    const secretAccessKey = process.env.GROUP_UPLOAD_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY;
    if (!bucket || !endpoint || !region || !accessKeyId || !secretAccessKey) {
      return NextResponse.json({ error: "Image storage is not configured." }, { status: 500 });
    }
    const client = new S3Client({
      region,
      endpoint: endpoint.endsWith("/") ? endpoint.slice(0, -1) : endpoint,
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey }
    });
    const object = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    if (!object.Body) return new NextResponse(null, { status: 404 });
    const contentType = object.ContentType || "application/octet-stream";
    if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(contentType)) {
      return NextResponse.json({ error: "Unsupported image type." }, { status: 415 });
    }
    const bytes = await object.Body.transformToByteArray();
    const body = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(body).set(bytes);
    return new NextResponse(body, {
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch (error) {
    console.error("Sweep Feet product image delivery failed", error);
    return NextResponse.json({ error: "Unable to load product image." }, { status: 404 });
  }
}