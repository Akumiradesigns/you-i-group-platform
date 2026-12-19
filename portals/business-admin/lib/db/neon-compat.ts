import postgres from "postgres";

/**
 * Transitional compatibility adapter for the existing tagged-SQL call sites.
 * It keeps their query shape while moving the actual wire-protocol connection
 * from Neon HTTP to the Supabase PostgreSQL pooler.
 */
export function neon(connectionString: string) {
  if (!connectionString) throw new Error("DATABASE_URL is not configured");
  return postgres(connectionString, {
    ssl: "require",
    max: 10,
    prepare: false,
    connect_timeout: 10,
    idle_timeout: 20,
  }) as any;
}
