import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getBusinessForSlug } from "@/lib/auth/business-access";

export const runtime = "nodejs";

const allowedTypes: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif"
};

export async function POST(request: Request) {
  try {
    const access = await getBusinessForSlug("sweep-feet");
    if (!access.ok) return NextResponse.json({ error: access.error }, { status: access.status });

    const bucket = process.env.SWEEP_FEET_IMAGE_BUCKET || process.env.GROUP_UPLOAD_BUCKET;
    const endpoint = process.env.GROUP_UPLOAD_ENDPOINT || process.env.AWS_ENDPOINT_URL_S3;
    const region = process.env.GROUP_UPLOAD_REGION || process.env.AWS_REGION;
    const accessKeyId = process.env.GROUP_UPLOAD_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID;
    const secretAccessKey = process.env.GROUP_UPLOAD_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY;
    if (!bucket || !endpoint || !region || !accessKeyId || !secretAccessKey) {
      return NextResponse.json({ error: "Product image storage is not configured." }, { status: 500 });
    }

    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 });
    const extension = allowedTypes[file.type];
    if (!extension) return NextResponse.json({ error: "Use a JPG, PNG, WEBP or AVIF image." }, { status: 400 });
    if (file.size < 1 || file.size > 8 * 1024 * 1024) {
      return NextResponse.json({ error: "Each product image must be 8 MB or smaller." }, { status: 400 });
    }

    const key = `businesses/${access.business.id}/products/${randomUUID()}.${extension}`;
    const client = new S3Client({
      region,
      endpoint: endpoint.endsWith("/") ? endpoint.slice(0, -1) : endpoint,
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey }
    });
    await client.send(new PutObjectCommand({
      Bucket: bucket, Key: key, Body: Buffer.from(await file.arrayBuffer()),
      ContentType: file.type, CacheControl: "public, max-age=31536000, immutable"
    }));

    const publicBase = process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : "";
    if (!publicBase) return NextResponse.json({ error: "Public image delivery is not configured." }, { status: 500 });
    const imageUrl = `${publicBase}/api/sweep-feet/image?key=${encodeURIComponent(key)}`;
    return NextResponse.json({ imageUrl });
  } catch (error) {
    console.error("Sweep Feet product image upload failed", error);
    return NextResponse.json({ error: "Unable to upload the product image. Please check storage access and try again." }, { status: 500 });
  }
}