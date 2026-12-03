import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { auth } from "@/lib/auth/server";

export const runtime = "nodejs";
type Body = Record<string, unknown>;
const textValue = (value: unknown) => typeof value === "string" ? value.trim() : "";
const nullable = (value: unknown) => textValue(value) || null;
function dateValue(value: unknown) {
  const raw = textValue(value);
  if (!raw) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? "INVALID" : date;
}
async function context() {
  const { data } = await auth.getSession();
  const email = data?.user?.email?.toLowerCase() || "";
  const allowed = [
    ...(process.env.PORTAL_ADMIN_EMAILS || "").split(","),
    ...(process.env.PORTAL_GROUP_ADMIN_EMAILS || "").split(",")
  ].map(value => value.trim().toLowerCase()).filter(Boolean);
  if (!email || !allowed.includes(email)) return { response: NextResponse.json({ error: "Not authorised." }, { status: 403 }) };
  if (process.env.PORTAL_BUSINESS_SLUG !== "management") return { response: NextResponse.json({ error: "This module is only available in the Management portal." }, { status: 403 }) };
  if (!process.env.DATABASE_URL) return { response: NextResponse.json({ error: "Database is not configured." }, { status: 500 }) };
  const sql = neon(process.env.DATABASE_URL);
  const businesses = await sql`SELECT "id" FROM public."Business" WHERE "slug" = 'management' AND "isActive" = true LIMIT 1`;
  if (!businesses.length) return { response: NextResponse.json({ error: "Management business record not found." }, { status: 404 }) };
  return { sql, businessId: String(businesses[0].id) };
}
function clean(body: Body) {
  const displayName = textValue(body.displayName);
  const startDate = dateValue(body.startDate);
  const endDate = dateValue(body.endDate);
  if (!displayName) throw new Error("Talent name is required.");
  if (startDate === "INVALID" || endDate === "INVALID") throw new Error("Enter valid representation dates.");
  return {
    displayName, legalName: nullable(body.legalName), talentCategory: textValue(body.talentCategory) || "Creator",
    email: nullable(body.email), phone: nullable(body.phone), instagram: nullable(body.instagram), tiktok: nullable(body.tiktok),
    facebook: nullable(body.facebook), snapchat: nullable(body.snapchat),
    representationType: textValue(body.representationType) || "Exclusive",
    status: textValue(body.status) || "Active", startDate, endDate, notes: nullable(body.notes)
  };
}
export async function GET() {
  try {
    const ctx = await context();
    if ("response" in ctx) return ctx.response;
    const rows = await ctx.sql`SELECT "id","displayName","legalName","talentCategory","email","phone","instagram","tiktok","facebook","snapchat","representationType","status","startDate","endDate","notes","createdAt","updatedAt" FROM public."ManagementTalent" WHERE "businessId" = ${ctx.businessId} ORDER BY "updatedAt" DESC`;
    return NextResponse.json({ talents: rows });
  } catch (error) {
    console.error("Talent list failed", error);
    return NextResponse.json({ error: "Unable to load talent records." }, { status: 500 });
  }
}
export async function POST(request: Request) {
  try {
    const ctx = await context();
    if ("response" in ctx) return ctx.response;
    const input = clean(await request.json() as Body);
    const id = `talent_${randomUUID()}`;
    const rows = await ctx.sql`INSERT INTO public."ManagementTalent" ("id","businessId","displayName","legalName","talentCategory","email","phone","instagram","tiktok","facebook","snapchat","representationType","status","startDate","endDate","notes") VALUES (${id},${ctx.businessId},${input.displayName},${input.legalName},${input.talentCategory},${input.email},${input.phone},${input.instagram},${input.tiktok},${input.facebook},${input.snapchat},${input.representationType},${input.status},${input.startDate},${input.endDate},${input.notes}) RETURNING "id","displayName","legalName","talentCategory","email","phone","instagram","tiktok","facebook","snapchat","representationType","status","startDate","endDate","notes","createdAt","updatedAt"`;
    return NextResponse.json({ talent: rows[0] }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to save talent.";
    return NextResponse.json({ error: message }, { status: message.includes("required") || message.includes("valid") ? 400 : 500 });
  }
}
export async function PATCH(request: Request) {
  try {
    const ctx = await context();
    if ("response" in ctx) return ctx.response;
    const body = await request.json() as Body;
    const id = textValue(body.id);
    if (!id) return NextResponse.json({ error: "Talent record ID is required." }, { status: 400 });
    const input = clean(body);
    const rows = await ctx.sql`UPDATE public."ManagementTalent" SET "displayName"=${input.displayName},"legalName"=${input.legalName},"talentCategory"=${input.talentCategory},"email"=${input.email},"phone"=${input.phone},"instagram"=${input.instagram},"tiktok"=${input.tiktok},"facebook"=${input.facebook},"snapchat"=${input.snapchat},"representationType"=${input.representationType},"status"=${input.status},"startDate"=${input.startDate},"endDate"=${input.endDate},"notes"=${input.notes},"updatedAt"=CURRENT_TIMESTAMP WHERE "id"=${id} AND "businessId"=${ctx.businessId} RETURNING "id","displayName","legalName","talentCategory","email","phone","instagram","tiktok","facebook","snapchat","representationType","status","startDate","endDate","notes","createdAt","updatedAt"`;
    if (!rows.length) return NextResponse.json({ error: "Talent record not found." }, { status: 404 });
    return NextResponse.json({ talent: rows[0] });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update talent.";
    return NextResponse.json({ error: message }, { status: message.includes("required") || message.includes("valid") ? 400 : 500 });
  }
}
