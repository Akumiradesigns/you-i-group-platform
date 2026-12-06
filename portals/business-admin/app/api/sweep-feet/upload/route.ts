import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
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
    if (!access.ok) {
      return NextResponse.json({ error: access.error }, { status: access.status });
    }

    // Sweep Feet uses the same shared object-storage credentials as the other business portals.
    // Keep the legacy Sweep Feet variables as fallbacks for deployments that still define them.
    const bucket = process.env.SWEEP_FEET_IMAGE_BUCKET || process.env.GROUP_UPLOAD_BUCKET;
    const endpoint = process.env.GROUP_UPLOAD_ENDPOINT || process.env.AWS_ENDPOINT_URL_S3;
    const region = process.env.GROUP_UPLOAD_REGION || process.env.AWS_REGION;
    const accessKeyId = process.env.GROUP_UPLOAD_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID;
    const secretAccessKey = process.env.GROUP_UPLOAD_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY;
    if (!bucket || !endpoint || !region || !accessKeyId || !secretAccessKey) {
      return NextResponse.json({ error: "Product image storage is not configured." }, { status: 500 });
    }

    const body = await request.json() as { fileName?: string; contentType?: string; size?: number };
    const contentType = body.contentType || "";
    const extension = allowedTypes[contentType];
    const size = Number(body.size || 0);
    if (!extension) {
      return NextResponse.json({ error: "Use a JPG, PNG, WEBP or AVIF image." }, { status: 400 });
    }
    if (!Number.isFinite(size) || size < 1 || size > 8 * 1024 * 1024) {
      return NextResponse.json({ error: "Each product image must be 8 MB or smaller." }, { status: 400 });
    }

    const key = `businesses/${access.business.id}/products/${randomUUID()}.${extension}`;
    const client = new S3Client({
      region,
      endpoint: endpoint.endsWith("/") ? endpoint.slice(0, -1) : endpoint,
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey }
    });
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable"
    });
    const uploadUrl = await getSignedUrl(client, command, { expiresIn: 600 });
    const publicBase = process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : "";
    if (!publicBase) return NextResponse.json({ error: "Public image delivery is not configured." }, { status: 500 });
    const imageUrl = `${publicBase}/api/sweep-feet/image?key=${encodeURIComponent(key)}`;

    return NextResponse.json({
      uploadUrl,
      imageUrl,
      headers: { "Content-Type": contentType }
    });
  } catch (error) {
    console.error("Sweep Feet image upload signing failed", error);
    return NextResponse.json({ error: "Unable to prepare the image upload." }, { status: 500 });
  }
}
