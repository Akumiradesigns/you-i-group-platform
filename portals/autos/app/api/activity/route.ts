import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export function GET() { return NextResponse.json({error:"Autos administration is temporarily offline while its database is being replaced."},{status:503}); }