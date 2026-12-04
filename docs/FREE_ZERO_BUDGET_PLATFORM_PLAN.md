# Zero-budget platform and Neon removal plan

## Decision

The user has no budget for hosting, database, authentication, paid add-ons, file storage, or domain connection. Do not activate a paid plan, attach a paid add-on, enter a payment method, trigger a paid trial, or incur a charge. Keep the existing domain disconnected until the user says the platform is complete.

Neon is excluded from the target architecture. Do not provision new Neon resources or depend on Neon Auth.

## Candidate free-tier architecture

1. **Application hosting: Cloudflare Workers Free.**
   - Deploy the Next.js application to a temporary workers.dev address for private testing.
   - Do not connect the user's custom domain until they explicitly say the platform is ready.
   - The repository already includes OpenNext/Cloudflare dependencies in the root package, but the separate portals/business-admin application has not yet been configured or verified for Workers.
   - Cloudflare's published Workers Free limit is 100,000 requests per day. The Free plan also has CPU and bundle limits; test compatibility and size before relying on it.
   - Do not upgrade to Workers Paid. Configure application-side limits and fail closed when free limits are reached.

2. **Database and authentication: Supabase Free (PostgreSQL + Supabase Auth).**
   - This preserves PostgreSQL compatibility with the existing Prisma schema and SQL-oriented application more closely than moving the current system to SQLite/D1.
   - Published Free allowances currently include 500 MB database, 50,000 monthly active users, and 1 GB object storage. Free projects can pause after a week of low activity; automatic backups are not included.
   - Supabase Free is a development/early-use option, not a guarantee of always-on production service or durable backups. If it pauses or reaches quota, the app must show a clear unavailable/maintenance state and must never silently switch to paid usage.
   - Use Supabase Auth for the Group Owner and five dedicated business identities. Enforce the existing business membership model on the server. Never expose the service-role key to browser code.
   - Keep the Group Owner allowlist and business membership checks server-side. Disable public self-registration. Provision business users only from an authenticated Group Owner workflow.

3. **File storage: start with a hard-capped free allowance.**
   - Supabase Free Storage currently includes 1 GB and a 50 MB maximum individual upload. This is not enough for unrestricted long videos; video files must be compressed and limited, and storage usage must be monitored.
   - The existing shared attachment feature supports larger videos and therefore cannot be declared compatible until limits and upload flow are adjusted.
   - Cloudflare R2 currently advertises a 10 GB-month free allowance and no egress charge, but it is usage-metered beyond the free allowance. Do not enable R2 or attach billing until it is verified that the account can operate without a payment method and an enforced hard cap is in place. Do not promise unlimited free video storage.

## Migration approach (non-destructive)

1. Keep all current work on unified-admin-enhancement; never modify main or official-site-clone.
2. Do not change the live website, existing Railway service, production data, or the user's domain.
3. Build a Supabase-compatible authentication adapter and replace Neon Auth usage in the private admin app. The first Group Owner account must be securely bootstrapped; no password may be requested or stored in chat.
4. Replace Neon-specific database clients with a standard PostgreSQL connection path supported by the chosen free host. The application currently contains many SQL tagged-template calls and a Prisma Neon adapter; this requires a deliberate compatibility refactor, not a package-name substitution.
5. Export and preserve the existing PostgreSQL schema/data before any database move. No live data migration, schema reset, or deletion until a verified backup and a successful test import exist.
6. Adapt the shared attachment service to the chosen free storage limits. Keep every file private by default, retain business/record scoping, and never expose ownership documents or internal records to customers.
7. Test sign-in, Group Owner access, all five business scopes, orders, stock reservations/deductions, finance, customer tracking, uploads, and privacy before any deployment.
8. Only after the user confirms the platform is finished should the domain be connected.

## Current verified state

- The current branch is unified-admin-enhancement.
- portals/business-admin imports @neondatabase/auth in both browser and server auth clients.
- The business-admin database access layer and numerous API routes use @neondatabase/serverless.
- The root Prisma schema uses PostgreSQL, and the root package uses @prisma/adapter-neon. Cloudflare Hyperdrive is a documented free-tier bridge to Supabase Postgres, capped at 100,000 SQL statements per day.
- The private business-admin portal is a separate Next.js application. It does not yet have a verified Cloudflare Workers deployment configuration.
- Existing Neon-specific login provisioning code is not a working replacement authentication provider; it directly depends on Neon Auth and a Neon-specific schema.
- No authentication provider has been replaced, no database has been moved, no credentials have been created, no migrations have been applied, and nothing has been deployed as part of this plan.

## Important free-tier constraints

Free tiers have quotas, provider policies can change, and free services can pause or reject requests at quota. This project must fail safely rather than trigger paid upgrades. There is no promise of unlimited hosting, database, storage, backups, or automatic WhatsApp sending at zero cost.