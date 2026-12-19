import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { S3Client, PutObjectCommand, GetObjectCommand, HeadObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getBusinessForSlug } from "@/lib/auth/business-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const types: Record<string, { ext: string; max: number; category: string }> = {
  "image/jpeg": { ext: "jpg", max: 15 * 1024 * 1024, category: "image" },
  "image/png": { ext: "png", max: 15 * 1024 * 1024, category: "image" },
  "image/webp": { ext: "webp", max: 15 * 1024 * 1024, category: "image" },
  "image/avif": { ext: "avif", max: 15 * 1024 * 1024, category: "image" },
  "video/mp4": { ext: "mp4", max: 200 * 1024 * 1024, category: "video" },
  "video/quicktime": { ext: "mov", max: 200 * 1024 * 1024, category: "video" },
  "video/webm": { ext: "webm", max: 200 * 1024 * 1024, category: "video" },
  "application/pdf": { ext: "pdf", max: 30 * 1024 * 1024, category: "document" },
};
const clean = (v: unknown) => typeof v === "string" ? v.trim() : "";

function storage() {
  const endpoint = process.env.GROUP_UPLOAD_ENDPOINT || process.env.AWS_ENDPOINT_URL_S3 || "";
  const bucket = process.env.GROUP_UPLOAD_BUCKET || "";
  const region = process.env.GROUP_UPLOAD_REGION || process.env.AWS_REGION || "";
  const accessKeyId = process.env.GROUP_UPLOAD_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID || "";
  const secretAccessKey = process.env.GROUP_UPLOAD_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY || "";
  if (!endpoint || !bucket || !region || !accessKeyId || !secretAccessKey) return null;
  return {
    endpoint: endpoint.replace(/\/$/, ""),
    bucket,
    client: new S3Client({ region, endpoint, forcePathStyle: true, credentials: { accessKeyId, secretAccessKey } }),
  };
}

async function context(request: Request) {
  const slug = clean(new URL(request.url).searchParams.get("business"));
  if (!slug) return { error: NextResponse.json({ error: "Choose a business workspace." }, { status: 400 }) };
  const access = await getBusinessForSlug(slug);
  if (!access.ok) return { error: NextResponse.json({ error: access.error }, { status: access.status }) };
  if (!process.env.DATABASE_URL) return { error: NextResponse.json({ error: "Database is not configured." }, { status: 500 }) };
  const bucket = storage();
  if (!bucket) return { error: NextResponse.json({ error: "Shared private file storage is not configured yet. No upload has been made." }, { status: 503 }) };
  const sql = neon(process.env.DATABASE_URL);
  // Keep the publishing flag available even when this portal is deployed from its
  // subdirectory and the repository-root Prisma migration is not part of its build.
  await sql`ALTER TABLE public."BusinessAttachment" ADD COLUMN IF NOT EXISTS "isPublic" BOOLEAN NOT NULL DEFAULT FALSE`;
  await sql`ALTER TABLE public."BusinessAttachment" ADD COLUMN IF NOT EXISTS "filmTitle" TEXT`;
  return { business: access.business, email: access.access.email, isGroupAdmin: access.access.isGroupAdmin, sql, bucket };
}

async function relatedRecordExists(sql: any, businessId: string, entityType: string | null, entityId: string | null) {
  if (!entityType && !entityId) return true;
  if (!entityType || !entityId) return false;
  if (entityType === "CreationService") {
    const allowed = ["interior-design", "interior-decoration", "space-planning", "renovation", "3d-visualisation"];
    if (!allowed.includes(entityId || "")) return false;
    const businesses = await sql`SELECT "id" FROM public."Business" WHERE "id"=${businessId} AND "slug"='creation' LIMIT 1`;
    return businesses.length > 0;
  }
  if (entityType === "CreationProject") {
    const projects = await sql`SELECT "id" FROM public."CreationProject" WHERE "id"=${entityId} AND "businessId"=${businessId} LIMIT 1`;
    return projects.length > 0;
  }
  if (entityType === "ServiceRequest") {
    const rows = await sql`SELECT "id" FROM public."ServiceRequest" WHERE "id"=${entityId} AND "businessId"=${businessId} LIMIT 1`;
    return rows.length > 0;
  }
  if (entityType === "Product") {
    const rows = await sql`SELECT "id" FROM public."Product" WHERE "id"=${entityId} AND "businessId"=${businessId} LIMIT 1`;
    return rows.length > 0;
  }
  if (entityType === "Order") {
    const rows = await sql`SELECT "id" FROM public."Order" WHERE "id"=${entityId} AND "businessId"=${businessId} LIMIT 1`;
    return rows.length > 0;
  }
  if (entityType === "ManagementTalent") {
    const rows = await sql`SELECT "id" FROM public."ManagementTalent" WHERE "id"=${entityId} AND "businessId"=${businessId} LIMIT 1`;
    return rows.length > 0;
  }
  if (entityType === "ManagementClient") {
    const rows = await sql`SELECT "id" FROM public."ManagementClient" WHERE "id"=${entityId} AND "businessId"=${businessId} LIMIT 1`;
    return rows.length > 0;
  }
  if (entityType === "ManagementBooking") {
    const rows = await sql`SELECT "id" FROM public."ManagementBooking" WHERE "id"=${entityId} AND "businessId"=${businessId} LIMIT 1`;
    return rows.length > 0;
  }
  if (entityType === "ManagementContract") {
    const rows = await sql`SELECT "id" FROM public."ManagementContract" WHERE "id"=${entityId} AND "businessId"=${businessId} LIMIT 1`;
    return rows.length > 0;
  }
  if (entityType === "Vehicle") {
    const rows = await sql`SELECT "id" FROM public."Vehicle" WHERE "id"=${entityId} AND "businessId"=${businessId} LIMIT 1`;
    return rows.length > 0;
  }
  if (entityType === "AutosGallery") {
    const business = await sql`SELECT "id" FROM public."Business" WHERE "id"=${businessId} AND "slug"='autos' LIMIT 1`;
    return business.length > 0 && ["brand-new-preorder","foreign-used","nigerian-used","full-car-collection","auto-film-collection"].includes(entityId || "");
  }
  return false;
}

export async function GET(request: Request) {
  try {
    const ctx = await context(request);
    if ("error" in ctx) return ctx.error;
    if (ctx.business.slug === "autos" && ctx.business.role === "STAFF") return NextResponse.json({ error: "Administrator access is required to view private vehicle media." }, { status: 403 });
    const params = new URL(request.url).searchParams;
    const id = clean(params.get("id"));
    const entityType = clean(params.get("relatedEntityType"));
    const entityId = clean(params.get("relatedEntityId"));
    const unlinkedOnly = params.get("unlinkedOnly") === "true";
    if (unlinkedOnly && ctx.business.role === "STAFF" && !ctx.isGroupAdmin) return NextResponse.json({ error: "Administrator access is required to view general project media." }, { status: 403 });
    if (Boolean(entityType) !== Boolean(entityId)) return NextResponse.json({ error: "A linked record needs both its type and ID." }, { status: 400 });
    if (entityType && !(await relatedRecordExists(ctx.sql, ctx.business.id, entityType, entityId))) return NextResponse.json({ error: "Linked record not found in this business." }, { status: 404 });
    const rows = await ctx.sql`
      SELECT "id","fileName","filmTitle","contentType",CAST("sizeBytes" AS TEXT) AS "sizeBytes","category","relatedEntityType","relatedEntityId","isPublic","createdAt","storageKey"
      FROM public."BusinessAttachment"
      WHERE "businessId"=${ctx.business.id}
        AND (${id}='' OR "id"=${id})
        AND (${entityType}='' OR ("relatedEntityType"=${entityType} AND "relatedEntityId"=${entityId}))
        AND (${ctx.isGroupAdmin} OR ${ctx.business.slug !== "autos"} OR "category" <> 'document')
        AND (${unlinkedOnly} = FALSE OR ("relatedEntityType" IS NULL AND "relatedEntityId" IS NULL))
      ORDER BY "createdAt" DESC LIMIT 200
    `;
    if (id && !rows.length) return NextResponse.json({ error: "File not found." }, { status: 404 });
    if (id) {
      const url = await getSignedUrl(ctx.bucket.client, new GetObjectCommand({ Bucket: ctx.bucket.bucket, Key: String(rows[0].storageKey) }), { expiresIn: 300 });
      return NextResponse.json({ attachment: { ...rows[0], downloadUrl: url } });
    }
    return NextResponse.json({ attachments: rows.map((attachment: Record<string, unknown>) => { const { storageKey: _storageKey, ...row } = attachment; return row; }) });
  } catch (error) {
    console.error("Shared attachment list/download failed", error);
    return NextResponse.json({ error: "Unable to load this file." }, { status: 500 });
  }
}


export async function DELETE(request: Request) {
  try {
    const ctx = await context(request);
    if ("error" in ctx) return ctx.error;
    if (ctx.business.role === "STAFF" && !ctx.isGroupAdmin) return NextResponse.json({ error: "Administrator access is required to delete business media." }, { status: 403 });
    const id = clean(new URL(request.url).searchParams.get("id"));
    if (!id) return NextResponse.json({ error: "Choose a file to delete." }, { status: 400 });
    const rows = await ctx.sql`SELECT "id","storageKey","fileName","relatedEntityType","relatedEntityId","category" FROM public."BusinessAttachment" WHERE "id"=${id} AND "businessId"=${ctx.business.id} LIMIT 1`;
    if (!rows.length) return NextResponse.json({ error: "File not found in this business." }, { status: 404 });
    const file = rows[0];
    await ctx.bucket.client.send(new DeleteObjectCommand({ Bucket: ctx.bucket.bucket, Key: String(file.storageKey) }));
    if (file.relatedEntityType === "Product" && file.relatedEntityId && file.category === "image") {
      const publicImageUrl = "https://you-i-group-admin-production.up.railway.app/api/public/product-media/" + id;
      await ctx.sql`DELETE FROM public."ProductImage" WHERE "productId"=${file.relatedEntityId} AND "url"=${publicImageUrl}`;
    }
    if (ctx.business.slug === "autos" && file.relatedEntityType === "Vehicle" && file.relatedEntityId && file.category === "image") {
      const publicImageUrl = "https://you-i-group-admin-production.up.railway.app/api/public/autos-vehicle-media/" + id;
      await ctx.sql`DELETE FROM public."VehicleImage" WHERE "vehicleId"=${file.relatedEntityId} AND "url"=${publicImageUrl}`;
    }
    await ctx.sql`
      WITH removed AS (
        DELETE FROM public."BusinessAttachment" WHERE "id"=${id} AND "businessId"=${ctx.business.id}
        RETURNING "id","fileName","category"
      )
      INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
      SELECT ${randomUUID()},${ctx.business.id},NULL,'BUSINESS_FILE_DELETED','BusinessAttachment',removed."id",
        jsonb_build_object('fileName',removed."fileName",'category',removed."category"),NOW()
      FROM removed
    `;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Shared attachment deletion failed", error);
    return NextResponse.json({ error: "Unable to delete this file." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await context(request);
    if ("error" in ctx) return ctx.error;
    if (ctx.business.slug === "autos" && ctx.business.role === "STAFF") return NextResponse.json({ error: "Administrator access is required to manage private vehicle media." }, { status: 403 });
    const body = await request.json() as Record<string, unknown>;
    const action = clean(body.action);
    if (action === "updateFilmTitle") {
      if (ctx.business.slug !== "autos" || (ctx.business.role === "STAFF" && !ctx.isGroupAdmin)) return NextResponse.json({ error: "Autos administrator access is required to edit film titles." }, { status: 403 });
      const id = clean(body.id), filmTitle = clean(body.filmTitle).slice(0, 120);
      if (!id || !filmTitle) return NextResponse.json({ error: "Enter a video title." }, { status: 400 });
      const rows = await ctx.sql`UPDATE public."BusinessAttachment" SET "filmTitle"=${filmTitle},"updatedAt"=NOW() WHERE "id"=${id} AND "businessId"=${ctx.business.id} AND "category"='video' AND "contentType" LIKE 'video/%' AND "relatedEntityType"='AutosGallery' AND "relatedEntityId"='auto-film-collection' RETURNING "id","filmTitle"`;
      if (!rows.length) return NextResponse.json({ error: "Standalone film not found." }, { status: 404 });
      return NextResponse.json({ ok: true, attachment: rows[0] });
    }
    if (action === "publish") {
      const fileId = clean(body.id);
      const published = body.isPublic === true;
      if (!fileId) return NextResponse.json({ error: "Choose a media file." }, { status: 400 });
      const isCreation = ctx.business.slug === "creation";
      const isSweepFeetJob = ctx.business.slug === "sweep-feet";
      if ((!isCreation && !isSweepFeetJob) || (ctx.business.role === "STAFF" && !ctx.isGroupAdmin)) {
        return NextResponse.json({ error: "Business administrator access is required to publish job media." }, { status: 403 });
      }
      const rows = await ctx.sql`UPDATE public."BusinessAttachment"
        SET "isPublic"=${published}, "updatedAt"=NOW()
        WHERE "id"=${fileId} AND "businessId"=${ctx.business.id}
          AND (
            (${isCreation} AND "relatedEntityType" IN ('CreationService','CreationProject'))
            OR (${isSweepFeetJob} AND "relatedEntityType"='ServiceRequest')
          )
          AND "category" IN ('image','video')
          AND ("contentType" LIKE 'image/%' OR "contentType" LIKE 'video/%')
        RETURNING "id","fileName","isPublic","relatedEntityId"`;
      if (!rows.length) return NextResponse.json({ error: "Eligible job media file not found." }, { status: 404 });
      await ctx.sql`INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
        VALUES (${randomUUID()},${ctx.business.id},NULL,${published ? (isCreation ? "CREATION_MEDIA_PUBLISHED" : "SWEEP_FEET_JOB_MEDIA_PUBLISHED") : (isCreation ? "CREATION_MEDIA_UNPUBLISHED" : "SWEEP_FEET_JOB_MEDIA_UNPUBLISHED")},'BusinessAttachment',${fileId},
          jsonb_build_object('fileName',${rows[0].fileName},'relatedEntityId',${rows[0].relatedEntityId}),NOW())`;
      return NextResponse.json({ ok: true, attachment: rows[0] });
    }
    if (action === "prepare") {
      const contentType = clean(body.contentType);
      const spec = types[contentType];
      const size = Number(body.sizeBytes);
      const fileName = clean(body.fileName).slice(0, 240);
      const entityType = clean(body.relatedEntityType).slice(0, 60) || null;
      const entityId = clean(body.relatedEntityId).slice(0, 120) || null;
      const filmTitle = clean(body.filmTitle).slice(0, 120);
      if (ctx.business.slug === "autos" && spec?.category === "video" && entityType === "AutosGallery" && entityId === "auto-film-collection" && !filmTitle) return NextResponse.json({ error: "Enter a title for standalone videos or link the video to a vehicle." }, { status: 400 });
      if (!entityType && !entityId && ctx.business.role === "STAFF" && !ctx.isGroupAdmin) {
        return NextResponse.json({ error: "Business administrator access is required for general project media uploads." }, { status: 403 });
      }
      if (!spec || !Number.isSafeInteger(size) || size <= 0 || size > spec.max || !fileName) {
        return NextResponse.json({ error: "Choose a supported image, video or PDF within the file-size limit." }, { status: 400 });
      }
      if (ctx.business.slug === "autos" && spec.category === "document" && !ctx.isGroupAdmin) {
        return NextResponse.json({ error: "Vehicle ownership and other Autos documents are restricted to the Group Owner." }, { status: 403 });
      }
      if (Boolean(entityType) !== Boolean(entityId)) return NextResponse.json({ error: "A linked record needs both its type and ID." }, { status: 400 });
      if (!(await relatedRecordExists(ctx.sql, ctx.business.id, entityType, entityId))) return NextResponse.json({ error: "Linked record not found in this business." }, { status: 404 });
      const key = `businesses/${ctx.business.id}/attachments/${randomUUID()}.${spec.ext}`;
      const uploadUrl = await getSignedUrl(ctx.bucket.client, new PutObjectCommand({
        Bucket: ctx.bucket.bucket, Key: key, ContentType: contentType,
        Metadata: { businessid: ctx.business.id },
      }), { expiresIn: 600 });
      return NextResponse.json({ uploadUrl, storageKey: key, contentType, maxBytes: spec.max, category: spec.category, headers: { "Content-Type": contentType, "x-amz-meta-businessid": ctx.business.id } }, { status: 201 });
    }
    if (action === "complete") {
      const key = clean(body.storageKey);
      const fileName = clean(body.fileName).slice(0, 240);
      const contentType = clean(body.contentType);
      const spec = types[contentType];
      const size = Number(body.sizeBytes);
      const category = clean(body.category);
      const entityType = clean(body.relatedEntityType).slice(0, 60) || null;
      const entityId = clean(body.relatedEntityId).slice(0, 120) || null;
      const filmTitle = clean(body.filmTitle).slice(0, 120);
      if (ctx.business.slug === "autos" && spec?.category === "video" && entityType === "AutosGallery" && entityId === "auto-film-collection" && !filmTitle) return NextResponse.json({ error: "Enter a title for standalone videos or link the video to a vehicle." }, { status: 400 });
      if (!entityType && !entityId && ctx.business.role === "STAFF" && !ctx.isGroupAdmin) {
        return NextResponse.json({ error: "Business administrator access is required for general project media uploads." }, { status: 403 });
      }
      const prefix = `businesses/${ctx.business.id}/attachments/`;
      if (!key.startsWith(prefix) || !spec || !fileName || !Number.isSafeInteger(size) || size <= 0 || size > spec.max || category !== spec.category || Boolean(entityType) !== Boolean(entityId)) {
        return NextResponse.json({ error: "Invalid file details." }, { status: 400 });
      }
      if (ctx.business.slug === "autos" && spec.category === "document" && !ctx.isGroupAdmin) {
        return NextResponse.json({ error: "Vehicle ownership and other Autos documents are restricted to the Group Owner." }, { status: 403 });
      }
      if (!(await relatedRecordExists(ctx.sql, ctx.business.id, entityType, entityId))) return NextResponse.json({ error: "Linked record not found in this business." }, { status: 404 });
      const head = await ctx.bucket.client.send(new HeadObjectCommand({ Bucket: ctx.bucket.bucket, Key: key }));
      if (Number(head.ContentLength) !== size || head.ContentType !== contentType || head.Metadata?.businessid !== ctx.business.id) {
        return NextResponse.json({ error: "Uploaded file verification failed." }, { status: 400 });
      }
      const id = randomUUID();
      const rows = await ctx.sql`
        WITH saved AS (
          INSERT INTO public."BusinessAttachment"
            ("id","businessId","uploadedByEmail","fileName","contentType","sizeBytes","storageKey","category","relatedEntityType","relatedEntityId","filmTitle","isPublic","createdAt","updatedAt")
          VALUES (${id},${ctx.business.id},${ctx.email},${fileName},${contentType},${size},${key},${category},${entityType},${entityId},${ctx.business.slug === "autos" && spec.category === "video" && entityType === "AutosGallery" ? filmTitle : null},FALSE,NOW(),NOW())
          RETURNING "id","fileName","contentType","sizeBytes","category","createdAt"
        ), audited AS (
          INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
          SELECT ${randomUUID()},${ctx.business.id},NULL,'BUSINESS_FILE_UPLOADED','BusinessAttachment',saved."id",
            jsonb_build_object('fileName',saved."fileName",'category',saved."category",'uploadedBy',${ctx.email}::text),NOW()
          FROM saved RETURNING "id"
        )
        SELECT saved.* FROM saved INNER JOIN audited ON TRUE
      `;
      // Autos vehicle photos and videos are public storefront media immediately after upload.
      // Ownership documents remain private and never enter the vehicle media collection.
      if (ctx.business.slug === "autos" && (entityType === "Vehicle" || entityType === "AutosGallery") && entityId && (spec.category === "image" || spec.category === "video")) {
        await ctx.sql`UPDATE public."BusinessAttachment" SET "isPublic"=TRUE,"updatedAt"=NOW() WHERE "id"=${id} AND "businessId"=${ctx.business.id}`;
        if (entityType === "Vehicle" && spec.category === "image") {
          const publicImageUrl = "https://you-i-group-admin-production.up.railway.app/api/public/autos-vehicle-media/" + id;
          const existing = await ctx.sql`SELECT "id" FROM public."VehicleImage" WHERE "url"=${publicImageUrl} LIMIT 1`;
          if (!existing.length) {
            const countRows = await ctx.sql`SELECT COUNT(*)::int AS count FROM public."VehicleImage" WHERE "vehicleId"=${entityId}`;
            await ctx.sql`INSERT INTO public."VehicleImage" ("id","vehicleId","url","altText","sortOrder") VALUES (${randomUUID()},${entityId},${publicImageUrl},${fileName},${Number(countRows[0]?.count || 0)})`;
          }
        }
      }
      if (entityType === "Product" && entityId && spec.category === "image") {
        const product = await ctx.sql`SELECT "id" FROM public."Product" WHERE "id"=${entityId} AND "businessId"=${ctx.business.id} AND "isActive"=true LIMIT 1`;
        if (product.length) {
          const countRows = await ctx.sql`SELECT COUNT(*)::int AS count FROM public."ProductImage" WHERE "productId"=${entityId}`;
          const sortOrder = Number(countRows[0]?.count || 0);
          const publicImageUrl = "https://you-i-group-admin-production.up.railway.app/api/public/product-media/" + id;
          await ctx.sql`INSERT INTO public."ProductImage" ("id","productId","url","altText","sortOrder") VALUES (${randomUUID()},${entityId},${publicImageUrl},${fileName},${sortOrder})`;
        }
      }
      return NextResponse.json({ attachment: rows[0] }, { status: 201 });
    }
    return NextResponse.json({ error: "Choose a valid upload action." }, { status: 400 });
  } catch (error) {
    console.error("Shared attachment upload failed", error);
    return NextResponse.json({ error: "Unable to complete this upload." }, { status: 500 });
  }
}
