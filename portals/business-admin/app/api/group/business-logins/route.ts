import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { getBusinessAccess } from "@/lib/auth/business-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const businesses = [
  { slug: "creation", label: "You & I Creation" },
  { slug: "management", label: "You & I Management" },
  { slug: "sweep-feet", label: "Sweep Feet Cleaning Services" },
  { slug: "autos", label: "You & I Autos" },
  { slug: "structural", label: "Structural" },
] as const;
const clean = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";

async function ownerContext() {
  const access = await getBusinessAccess();
  if (!access.ok) return { error: NextResponse.json({ error: access.error }, { status: access.status }) };
  if (!access.access.isGroupAdmin) return { error: NextResponse.json({ error: "Only the Group Owner can provision business logins." }, { status: 403 }) };
  if (!process.env.DATABASE_URL) return { error: NextResponse.json({ error: "The administration database is not configured." }, { status: 500 }) };
  return { email: access.access.email, sql: neon(process.env.DATABASE_URL) };
}

export async function GET() {
  try {
    const ctx = await ownerContext(); if ("error" in ctx) return ctx.error;
    const rows = await ctx.sql`
      SELECT b."id" AS "businessId", b."slug", b."name", u."email", u."name" AS "loginName", m."role"
      FROM public."Business" b
      LEFT JOIN public."BusinessMembership" m ON m."businessId" = b."id"
      LEFT JOIN public."User" u ON u."id" = m."userId"
      WHERE b."isActive" = true AND b."slug" IN ('creation','management','sweep-feet','autos','structural')
      ORDER BY b."name"
    `;
    return NextResponse.json({ businesses: rows }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Business login assignments read failed", error);
    return NextResponse.json({ error: "Unable to load business login assignments." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const ctx = await ownerContext(); if ("error" in ctx) return ctx.error;
    const body = await request.json();
    const slug = clean(body.businessSlug, 40);
    const email = clean(body.email, 254).toLowerCase();
    const name = clean(body.name, 120);
    const password = typeof body.password === "string" ? body.password : "";
    if (!businesses.some(item => item.slug === slug) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name) {
      return NextResponse.json({ error: "Choose a business and enter a valid login email and account name." }, { status: 400 });
    }
    if (password && (password.length < 12 || password.length > 128)) {
      return NextResponse.json({ error: "A new password must be at least 12 characters and no more than 128 characters." }, { status: 400 });
    }

    const businessRows = await ctx.sql`
      SELECT "id", "name", "slug" FROM public."Business"
      WHERE "slug" = ${slug} AND "isActive" = true LIMIT 1
    `;
    if (!businessRows.length) return NextResponse.json({ error: "The selected business is not configured." }, { status: 404 });

    const existingAuth = await ctx.sql`
      SELECT "id", "email", "name" FROM neon_auth."user" WHERE LOWER("email") = ${email} LIMIT 1
    `;
    if (existingAuth.length && password) {
      return NextResponse.json({ error: "This email already has a Neon Auth identity. Leave the password blank to link it; do not overwrite an existing account password here." }, { status: 409 });
    }

    if (!existingAuth.length) {
      if (!password) return NextResponse.json({ error: "This email has no login account yet. Enter an initial password to create it." }, { status: 400 });
      const authBase = process.env.NEON_AUTH_BASE_URL;
      const cookie = request.headers.get("cookie");
      if (!authBase || !cookie) {
        return NextResponse.json({ error: "The secure authentication administration session is unavailable. No account was created." }, { status: 503 });
      }

      // Managed Neon Auth keeps public registration disabled. Only the authenticated
      // Group Owner can create a user through the managed Admin plugin endpoint.
      const authResponse = await fetch((authBase.endsWith("/") ? authBase.slice(0, -1) : authBase) + "/admin/create-user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          cookie,
          origin: request.headers.get("origin") || new URL(request.url).origin,
        },
        body: JSON.stringify({ email, password, name, role: "user" }),
        cache: "no-store",
      });
      if (!authResponse.ok) {
        const providerMessage = await authResponse.text().catch(() => "");
        console.error("Managed Auth admin user creation rejected", { status: authResponse.status, message: providerMessage.slice(0, 250) });
        return NextResponse.json({
          error: authResponse.status === 401 || authResponse.status === 403
            ? "The Group Owner authentication session does not have permission to create accounts."
            : authResponse.status === 409
              ? "A login already exists for this email. Refresh the assignments and link the existing account."
              : "The authentication provider could not create this account. No business access was assigned.",
        }, { status: authResponse.status === 401 || authResponse.status === 403 ? 403 : 409 });
      }
    }

    const authRows = await ctx.sql`
      SELECT "id", "email", "name" FROM neon_auth."user" WHERE LOWER("email") = ${email} LIMIT 1
    `;
    if (!authRows.length) return NextResponse.json({ error: "The login provider did not confirm the account. No business access was assigned." }, { status: 502 });

    const userId = "usr_" + randomUUID();
    const membershipId = "mem_" + randomUUID();
    const auditId = randomUUID();
    const placeholderHash = "managed-auth-only:" + randomUUID();
    const rows = await ctx.sql`
      WITH target AS MATERIALIZED (
        SELECT "id" FROM public."User" WHERE LOWER("email") = ${email} FOR UPDATE
      ), new_user AS (
        INSERT INTO public."User" ("id","name","email","passwordHash","isActive","createdAt","updatedAt")
        SELECT ${userId},${name},${email},${placeholderHash},true,NOW(),NOW()
        WHERE NOT EXISTS (SELECT 1 FROM target)
        ON CONFLICT ("email") DO NOTHING
        RETURNING "id"
      ), chosen AS MATERIALIZED (
        SELECT "id" FROM target UNION ALL SELECT "id" FROM new_user
      ), eligible AS MATERIALIZED (
        SELECT c."id" FROM chosen c
        WHERE NOT EXISTS (SELECT 1 FROM public."BusinessMembership" m WHERE m."userId" = c."id")
      ), enabled_user AS (
        UPDATE public."User" u SET "isActive" = true, "name" = ${name}, "updatedAt" = NOW()
        FROM eligible e WHERE u."id" = e."id"
        RETURNING u."id"
      ), member AS (
        INSERT INTO public."BusinessMembership" ("id","userId","businessId","role","createdAt")
        SELECT ${membershipId}, e."id", b."id", 'BUSINESS_ADMIN'::"StaffRole", NOW()
        FROM enabled_user e CROSS JOIN public."Business" b
        WHERE b."id" = ${businessRows[0].id} AND b."isActive" = true
        RETURNING "userId","businessId","role"
      ), audited AS (
        INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
        SELECT ${auditId}, m."businessId", NULL, 'BUSINESS_LOGIN_PROVISIONED', 'BusinessMembership', m."userId",
          jsonb_build_object('loginEmail',${email},'businessSlug',${slug},'role',m."role",'provisionedBy',${ctx.email}), NOW()
        FROM member m RETURNING "id"
      )
      SELECT m."userId",m."businessId",m."role" FROM member m JOIN audited a ON TRUE
    `;
    if (!rows.length) {
      return NextResponse.json({ error: "This email is already assigned to a business, or the account could not be mapped. Each business login must have exactly one business assignment." }, { status: 409 });
    }
    return NextResponse.json({
      created: true,
      business: businesses.find(item => item.slug === slug)?.label,
      email,
      role: "BUSINESS_ADMIN",
      message: "The login account is created or linked and assigned to this business. The password is never stored in the business database.",
    }, { status: 201 });
  } catch (error) {
    console.error("Business login provisioning failed", error);
    return NextResponse.json({ error: "Unable to provision this business login. No credentials were returned or logged." }, { status: 500 });
  }
}
