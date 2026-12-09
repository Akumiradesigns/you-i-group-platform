import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      return NextResponse.json({ status: "unavailable" }, { status: 503 });
    }

    const sql = neon(connectionString);
    await sql`SELECT 1`;

    return NextResponse.json(
      { status: "ok" },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Database health check failed", error);
    return NextResponse.json({ status: "unavailable" }, { status: 503 });
  }
}
