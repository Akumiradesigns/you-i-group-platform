import { NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/customer-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const account = await getCustomerSession();
    if (!account) return NextResponse.json({ account: null }, { status: 401, headers: { "Cache-Control": "no-store" } });
    return NextResponse.json({ account }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Customer accounts are not configured yet." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
