import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { auth } from "@/lib/auth/server";

export const runtime = "nodejs";

const allowedTypes: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif"
};

export async function POST(request: Request) {
  try {
    const { data } = await auth.getSession();
    const email = data?.user?.email?.toLowerCase() || "";
    const allowed = [
      ...(process.env.PORTAL_ADMIN_EMAILS || "").split(","),
      ...(process.env.PORTAL_GROUP_ADMIN_EMAILS || "").split(",")
    ].map((value) => value.trim().toLowerCase()).filter(Boolean);

    if (!email || !allowed.includes(email)) {
      return NextResponse.json({ error: "Not authorised." }, { status: 403 });
    }
    if (process.env.PORTAL_BUSINESS_SLUG !== "sweep-feet") {
      return NextResponse.json({ error: "Sweep Feet portal only." }, { status: 403 });
    }

    const bucket = process.env.SWEEP_FEET_IMAGE_BUCKET;
    const endpoint = process.env.AWS_ENDPOINT_URL_S3;
    const region = process.env.AWS_REGION;
    const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
    const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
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

    const key = `products/${randomUUID()}.${extension}`;
    const client = new S3Client({
      region,
      endpoint,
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
    const imageUrl = `${endpoint.replace(/\/$/, "")}/${bucket}/${key}`;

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
