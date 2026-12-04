import { neon } from "@neondatabase/serverless";
import { auth } from "@/lib/auth/server";

export type BusinessAccess = {
  email: string;
  isGroupAdmin: boolean;
  businesses: Array<{ id: string; slug: string; name: string; role: "GROUP_ADMIN" | "BUSINESS_ADMIN" | "STAFF" }>;
};

export type BusinessAccessResult =
  | { ok: true; access: BusinessAccess }
  | { ok: false; status: 401 | 403 | 500; error: string };

/**
 * Resolve business access from the authenticated server session and database memberships.
 * Never accepts a business ID or role from the browser as proof of access.
 *
 * The Group Owner email is a bootstrap fallback for the first private deployment.
 * PORTAL_GROUP_ADMIN_EMAILS can override it with a comma-separated allowlist.
 */
const bootstrapGroupOwnerEmail = "akuchebem1@gmail.com";

export async function getBusinessAccess(): Promise<BusinessAccessResult> {
  const { data } = await auth.getSession();
  const email = data?.user?.email?.trim().toLowerCase() || "";
  if (!email) return { ok: false, status: 401, error: "Please sign in to continue." };

  if (!process.env.DATABASE_URL) {
    return { ok: false, status: 500, error: "The administration database is not configured." };
  }

  const configuredGroupAdmins = (process.env.PORTAL_GROUP_ADMIN_EMAILS || "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  const groupAdmins = configuredGroupAdmins.length ? configuredGroupAdmins : [bootstrapGroupOwnerEmail];
  const isGroupAdmin = groupAdmins.includes(email);
  const sql = neon(process.env.DATABASE_URL);

  if (isGroupAdmin) {
    const rows = await sql`SELECT "id", "slug", "name" FROM public."Business" WHERE "isActive" = true ORDER BY "name" ASC`;
    return {
      ok: true,
      access: {
        email,
        isGroupAdmin: true,
        businesses: rows.map((row) => ({
          id: String(row.id),
          slug: String(row.slug),
          name: String(row.name),
          role: "GROUP_ADMIN" as const,
        })),
      },
    };
  }

  const rows = await sql`
    SELECT b."id", b."slug", b."name", m."role"
    FROM public."User" u
    INNER JOIN public."BusinessMembership" m ON m."userId" = u."id"
    INNER JOIN public."Business" b ON b."id" = m."businessId"
    WHERE LOWER(u."email") = ${email}
      AND u."isActive" = true
      AND b."isActive" = true
    ORDER BY b."name" ASC
  `;

  if (!rows.length) {
    return { ok: false, status: 403, error: "This account has not been assigned access to a business." };
  }

  if (rows.length !== 1) {
    return {
      ok: false,
      status: 403,
      error: "This login must be assigned to exactly one business. Contact the Group Owner.",
    };
  }

  return {
    ok: true,
    access: {
      email,
      isGroupAdmin: false,
      businesses: rows.map((row) => ({
        id: String(row.id),
        slug: String(row.slug),
        name: String(row.name),
        role: String(row.role) as "BUSINESS_ADMIN" | "STAFF",
      })),
    },
  };
}

export async function getBusinessForSlug(slug: string) {
  const result = await getBusinessAccess();
  if (!result.ok) return result;
  const business = result.access.businesses.find((item) => item.slug === slug);
  if (!business) {
    return { ok: false as const, status: 403 as const, error: "You do not have access to this business." };
  }
  return { ok: true as const, access: result.access, business };
}
