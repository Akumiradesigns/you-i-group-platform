# YOU & I business private administration portal

This is one reusable private portal application that is deployed as four separate Netlify sites — one each for YOU & I Management, Sweep Feet Cleaning Services, YOU & I Autos and Structural. Separate sites keep business access isolated while avoiding four divergent copies of the same security code.

## Separate Netlify sites
Connect each site to this repository and set the base directory to `portals/business-admin`, build command to `npm run build`, and use the Netlify Next.js runtime. Configure a different `PORTAL_BUSINESS_SLUG`, `PORTAL_ADMIN_EMAILS` and unique `NEON_AUTH_COOKIE_SECRET` on each site:
- Management: `management`
- Sweep Feet: `sweep-feet`
- Autos: `autos`
- Structural: `structural`

## Required environment variables
- `NEON_AUTH_BASE_URL`: existing Neon Auth URL for the platform database branch.
- `NEON_AUTH_COOKIE_SECRET`: newly generated random secret of at least 32 characters; unique per site.
- `DATABASE_URL`: server-only PostgreSQL connection string.
- `PORTAL_BUSINESS_SLUG`: exactly one of the four slugs above.
- `PORTAL_ADMIN_EMAILS`: comma-separated staff emails authorised for this business only.
- `PORTAL_GROUP_ADMIN_EMAILS`: optional comma-separated group administrators explicitly granted access across business portals.

Public sign-up is disabled. Each deployment uses its own host-only session cookie and its own business allowlist. The dashboard resolves the business ID from the configured slug on the server; it does not trust a business ID supplied by the browser.

## Implementation boundary
The current version provides private sign-in, session protection and a business-scoped activity overview. Business-specific create/edit workflows (talent and campaign records, cleaning job management, vehicle inventory management and construction project management) are the next implementation stage. Do not treat this overview as a complete operational system or production launch until those workflows and access tests are completed.
