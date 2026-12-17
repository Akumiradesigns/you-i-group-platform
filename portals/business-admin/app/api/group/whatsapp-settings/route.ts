import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getBusinessAccess } from "@/lib/auth/business-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function normalizeNumber(value: unknown): string | null {
  if (typeof value !== "string") throw new Error("Enter a WhatsApp number or leave it blank to clear it.");
  const raw = value.trim();
  if (!raw) return null;
  const compact = raw.replace(/[\s()-]/g, "");
  let normalized = compact;
  if (/^0\d{10}$/.test(compact)) normalized = "+234" + compact.slice(1);
  else if (/^234\d{10}$/.test(compact)) normalized = "+" + compact;
  else if (/^\+\d{8,15}$/.test(compact)) normalized = compact;
  else throw new Error("Enter an international number, for example +2348012345678. Nigerian numbers beginning with 0 are also accepted.");
  const digits = normalized.slice(1);
  if (digits.length < 8 || digits.length > 15) throw new Error("The WhatsApp number must contain 8 to 15 digits.");
  return normalized;
}

async function groupOwner() {
  const access = await getBusinessAccess();
  if (!access.ok) return { response: NextResponse.json({ error: access.error }, { status: access.status }) };
  if (!access.access.isGroupAdmin) return { response: NextResponse.json({ error: "Only the Group Owner can manage business notification recipients." }, { status: 403 }) };
  if (!process.env.DATABASE_URL) return { response: NextResponse.json({ error: "The administration database is not configured." }, { status: 500 }) };
  return { access: access.access, sql: neon(process.env.DATABASE_URL) };
}

export async function GET() {
  try {
    const ctx = await groupOwner();
    if ("response" in ctx) return ctx.response;
    const rows = await ctx.sql`SELECT "id","slug","name","whatsappNumber" FROM public."Business" WHERE "isActive"=true ORDER BY "name" ASC`;
    return NextResponse.json({
      businesses: rows.map((row: Record<string, unknown>) => ({
        id: String(row.id), slug: String(row.slug), name: String(row.name),
        whatsappNumber: row.whatsappNumber ? String(row.whatsappNumber) : "",
        connectionStatus: "NOT_CONNECTED",
      })),
      providerConnected: false,
    });
  } catch (error) {
    console.error("WhatsApp recipient settings read failed", error);
    return NextResponse.json({ error: "Unable to load notification settings." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await groupOwner();
    if ("response" in ctx) return ctx.response;
    const body = await request.json() as Record<string, unknown>;
    const businessId = typeof body.businessId === "string" ? body.businessId.trim() : "";
    if (!businessId) return NextResponse.json({ error: "Choose a business." }, { status: 400 });
    const number = normalizeNumber(body.whatsappNumber);
    const rows = await ctx.sql`
      WITH updated AS (
        UPDATE public."Business"
        SET "whatsappNumber" = ${number}, "updatedAt" = NOW()
        WHERE "id" = ${businessId} AND "isActive" = true
        RETURNING "id","name","slug","whatsappNumber"
      )
      INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
      SELECT 'audit_' || gen_random_uuid()::text, updated."id", NULL,
        'BUSINESS_WHATSAPP_RECIPIENT_UPDATED', 'BusinessNotificationSettings', updated."id",
        jsonb_build_object('updatedBy', (${ctx.access.email})::text, 'recipientConfigured', (updated."whatsappNumber" IS NOT NULL)),
        NOW()
      FROM updated
      RETURNING "businessId"
    `;
    if (!rows.length) return NextResponse.json({ error: "Business not found or inactive." }, { status: 404 });
    return NextResponse.json({
      saved: true,
      whatsappNumber: number || "",
      connectionStatus: "NOT_CONNECTED",
      message: "Recipient number saved. WhatsApp sending is still disabled until a provider is separately configured and approved.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to save the notification recipient.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
