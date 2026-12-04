import { NextResponse } from "next/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Existing media objects are retained in S3. New uploads are paused until secure admin authentication is restored.
export function POST() { return NextResponse.json({error:"New media uploads are temporarily paused while administrator sign-in is being replaced. Existing photos and videos remain stored."},{status:503}); }