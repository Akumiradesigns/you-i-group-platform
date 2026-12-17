import { neon } from "@neondatabase/serverless";
import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const allowedEvents = new Set([
  "page_view",
  "whatsapp_click",
  "enquiry_click",
  "product_view",
  "add_to_cart",
  "checkout_started",
]);

const allowedBusinesses = new Set([
  "creation",
  "management",
  "sweep-feet",
  "autos",
  "structural",
]);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const businessSlug = typeof body.businessSlug === "string" ? body.businessSlug : "";
    const eventName = typeof body.eventName === "string" ? body.eventName : "";
    const path = typeof body.path === "string" ? body.path : "";

    if (!allowedBusinesses.has(businessSlug) || !allowedEvents.has(eventName)) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    if (!path.startsWith("/") || path.startsWith("//") || path.length > 500) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ ok: false }, { status: 503 });
    }

    const sessionId =
      typeof body.sessionId === "string" && /^[a-zA-Z0-9_-]{12,80}$/.test(body.sessionId)
        ? body.sessionId
        : null;
    let referrer: string | null = null;
    if (typeof body.referrer === "string") {
      try {
        const parsedReferrer = new URL(body.referrer);
        referrer = `${parsedReferrer.origin}${parsedReferrer.pathname}`.slice(0, 500);
      } catch {
        referrer = null;
      }
    }
    const deviceType = ["mobile", "tablet", "desktop"].includes(body.deviceType)
      ? body.deviceType
      : "unknown";
    const serializedMetadata =
      body.metadata && typeof body.metadata === "object" && !Array.isArray(body.metadata)
        ? JSON.stringify(body.metadata)
        : null;
    const metadata = serializedMetadata && serializedMetadata.length <= 1500
      ? serializedMetadata
      : null;

    const sql = neon(process.env.DATABASE_URL);
    const businessRows = await sql`
      SELECT "id" FROM public."Business"
      WHERE "slug" = ${businessSlug} AND "isActive" = true
      LIMIT 1
    `;
    if (!businessRows.length) return NextResponse.json({ ok: false }, { status: 404 });

    await sql`
      INSERT INTO public."WebsiteEvent"
        ("id", "businessId", "sessionId", "eventName", "path", "referrer", "deviceType", "metadata")
      VALUES
        (${randomUUID()}, ${businessRows[0].id}, ${sessionId}, ${eventName}, ${path},
         ${referrer}, ${deviceType}, ${metadata}::jsonb)
    `;

    return NextResponse.json({ ok: true }, { status: 202 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
