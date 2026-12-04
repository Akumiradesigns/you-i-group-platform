import { NextResponse } from "next/server";
const unavailable = () => NextResponse.json({error:"Administrator authentication is temporarily unavailable while the provider is being replaced."},{status:503});
export const GET = unavailable;
export const POST = unavailable;
export const PUT = unavailable;
export const DELETE = unavailable;
export const PATCH = unavailable;