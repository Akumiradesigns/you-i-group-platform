import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getBusinessAccess } from "@/lib/auth/business-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const result = await getBusinessAccess();
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    if (!process.env.DATABASE_URL) return NextResponse.json({ error: "The administration database is not configured." }, { status: 500 });
    const requestedSlug = new URL(request.url).searchParams.get("business")?.trim() || "";
    const businesses = requestedSlug
      ? result.access.businesses.filter((business) => business.slug === requestedSlug)
      : result.access.businesses;
    if (requestedSlug && !businesses.length) return NextResponse.json({ error: "You do not have access to this business." }, { status: 403 });
    const sql = neon(process.env.DATABASE_URL);
    const grouped = await Promise.all(businesses.map(async (business) => {
      const rows = await sql`SELECT n."id",n."eventType",n."recipientNumber",n."status",n."attempts",n."lastError",n."createdAt",b."name" AS "businessName"
        FROM public."BusinessNotification" n
        INNER JOIN public."Business" b ON b."id"=n."businessId"
        WHERE n."businessId"=${business.id}
        ORDER BY n."createdAt" DESC LIMIT 100`;
      return rows;
    }));
    const notifications = grouped.flat().map((row) => ({
      id: String(row.id), eventType: String(row.eventType),
      recipientNumber: row.recipientNumber ? String(row.recipientNumber) : "",
      status: String(row.status), attempts: Number(row.attempts || 0),
      lastError: row.lastError ? String(row.lastError) : "",
      createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt),
      businessName: String(row.businessName),
    })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return NextResponse.json({ notifications, providerConnected: false });
  } catch (error) {
    console.error("Business notification outbox read failed", error);
    return NextResponse.json({ error: "Unable to load notification queue." }, { status: 500 });
  }
}
