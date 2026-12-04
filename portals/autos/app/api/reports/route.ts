import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
const unavailable = () => NextResponse.json({error:"Business reports are temporarily unavailable while the Autos database is being replaced."},{status:503});
export const GET = unavailable;
export const POST = unavailable;