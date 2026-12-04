import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
const unavailable = () => NextResponse.json({error:"Vehicle cost records are temporarily unavailable while the Autos database is being replaced."},{status:503});
export const GET = unavailable;
export const POST = unavailable;
export const PATCH = unavailable;
export const DELETE = unavailable;