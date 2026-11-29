# Private administration portals

## Deployment boundary

The public group app remains the existing Netlify site at `https://you-i-group-platform.netlify.app`. Do not add staff login links, admin routes, or admin UI to that public app.

The YOU & I CREATION portal remains its own independent Netlify site using `portals/creation`.

The other four businesses use the reusable private portal application in `portals/business-admin`, deployed as four separate Netlify sites. Each site has its own URL, environment variables, Neon Auth trusted origin, unique cookie secret, and host-only session cookies:
- YOU & I MANAGEMENT — `PORTAL_BUSINESS_SLUG=management`
- SWEEP FEET CLEANING SERVICES — `PORTAL_BUSINESS_SLUG=sweep-feet`
- YOU & I AUTOS — `PORTAL_BUSINESS_SLUG=autos`
- STRUCTURAL — `PORTAL_BUSINESS_SLUG=structural`

For each site, use base directory `portals/business-admin`, build command `npm run build`, and the Netlify Next.js runtime. Do not change the public group's base directory or the Creation portal's base directory.

## Authentication and authorisation

- Keep public sign-up disabled. Use invitation/provisioning only for staff accounts.
- Require a valid server-verified session on every private page and every private read/write API.
- Enforce business scope on the server, not by hiding navigation.
- Each business site has its own `PORTAL_ADMIN_EMAILS` allowlist. A role in one portal must not grant access to another portal.
- Group-wide administrators, if any, must be explicitly listed in `PORTAL_GROUP_ADMIN_EMAILS` and audited.
- Deny by default. Unauthenticated users are redirected to sign-in; authenticated users without business permission receive an access-denied page.
- Use a different `NEON_AUTH_COOKIE_SECRET` for every site, at least 32 characters long.
- Add login throttling, secure cookie settings, CSRF/origin protections for mutations, audit logging, and security headers before production launch.
- Never store passwords in application tables or ask the owner to share passwords in chat.
- Register each deployed portal origin as a trusted Neon Auth domain before sign-in testing.

## Data boundaries

- Creation manages only Creation products, images, variants, inventory, orders and customers.
- Management manages only Management talent, client, booking, campaign, contract and payment records.
- Sweep Feet manages only its cleaning products, service enquiries, jobs, orders and customers.
- Autos manages only vehicle inventory, vehicle enquiries, sales/rental records and customers. No vehicle repair service.
- Structural manages only construction enquiries, inspections, quotations, projects and project updates.
- Every query and mutation must resolve the business from the configured slug and include the authenticated user's business permission.
- Do not mix Creation catalogue data with Management records or any other business's records.
- Keep the existing public catalogue API read-only and public only for active Creation catalogue data.

## Existing state and implementation sequence

- Public group site and the existing Creation portal are separate Netlify sites.
- The Creation portal contains its own sign-in foundation and product/stock administration code.
- The reusable business portal foundation now contains private sign-in, password reset, session protection and a server-scoped activity overview for Management, Sweep Feet, Autos and Structural.
- Business-specific create/edit screens and write APIs for these four businesses are not yet complete. Do not describe these dashboards as fully operational until the corresponding workflows and access tests have passed.
- Before launch, test unauthenticated access, wrong-business access, disabled accounts, direct API calls, cross-portal session isolation, and business-scoped database queries.

## Required environment variables

For each business-admin site:
- `NEON_AUTH_BASE_URL`: the existing Neon Auth URL for the platform database branch.
- `NEON_AUTH_COOKIE_SECRET`: a newly generated, unique random secret of at least 32 characters.
- `DATABASE_URL`: server-only PostgreSQL connection string.
- `PORTAL_BUSINESS_SLUG`: the exact slug for that Netlify site.
- `PORTAL_ADMIN_EMAILS`: comma-separated authorised administrators for that business only.
- `PORTAL_GROUP_ADMIN_EMAILS`: optional explicitly authorised group-wide administrators.

Do not place secrets in GitHub, browser variables, or source files.
