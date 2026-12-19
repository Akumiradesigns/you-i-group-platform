import postgres from "postgres";

type AdminSql = ReturnType<typeof postgres>;

const globalForAdminDb = globalThis as typeof globalThis & {
  __youIGroupAdminSql?: AdminSql;
};

/**
 * Reuse a bounded PostgreSQL pool across requests in the same server instance.
 * Creating and closing a single-connection client for every page/API request
 * caused avoidable connection setup and serialized concurrent dashboard reads.
 */
export function neon(connectionString: string) {
  if (!connectionString) throw new Error("DATABASE_URL is not configured");
  if (!globalForAdminDb.__youIGroupAdminSql) {
    globalForAdminDb.__youIGroupAdminSql = postgres(connectionString, {
      ssl: "require",
      max: 10,
      prepare: false,
      connect_timeout: 10,
      idle_timeout: 20,
      max_lifetime: 60 * 30,
    });
  }
  return globalForAdminDb.__youIGroupAdminSql as any;
}
