# YOU & I Group central private administration portal

This is the single private administration application for all five YOU & I Group businesses. Deploy one portal site from this directory; do not create separate Autos, Management, Sweep Feet or Structural portal sites.

## Central access model

- **Group Owner:** one central login with access to all active business workspaces, group-wide customer orders, business login provisioning, notification settings and shared reporting.
- **Business administrators:** access only to the business or businesses assigned to their account through `BusinessMembership`.
- **Staff:** access is restricted by their assigned business role and the permissions enforced by each server route.
- Public self-registration is disabled. The Group Owner provisions business accounts.
- Business access is resolved from the authenticated server session and database membership. Never trust a business ID, role or permission supplied by the browser.

The five workspaces are YOU & I Creation, YOU & I Management, Sweep Feet Cleaning Services, YOU & I Autos and Structural.

## Deployment

Create or retain one private Netlify project connected to `Akumiradesigns/you-i-group-platform`:

- Base directory: `portals/business-admin`
- Build command: `npm run build`
- Publish directory: `.next`
- Framework/runtime: Netlify Next.js runtime

Protect the deployed portal with the appropriate private access controls. Do not deploy this application under the public storefront route.

## Required environment variables

- `NEON_AUTH_BASE_URL`: Neon Auth URL for the shared platform authentication service.
- `NEON_AUTH_COOKIE_SECRET`: a newly generated random secret of at least 32 characters.
- `DATABASE_URL`: server-only PostgreSQL connection string for the shared platform database.
- `PORTAL_GROUP_ADMIN_EMAILS`: comma-separated allowlist for the Group Owner account(s). The matching identities must already exist in Neon Auth.

Do not configure a per-business deployment slug or separate per-business admin site. Business-level access is assigned through the shared database membership records.

## Autos workspace

The YOU & I Autos workspace lives inside this central portal. It includes:

- Vehicle inventory and listing management.
- Vehicle photos and video gallery uploads.
- Vehicle sales, customer records, deposits, instalments and outstanding balances.
- Vehicle acquisition and preparation costs.
- Vehicle profitability reporting.
- Private business files, separate from customer-facing vehicle media.

Ownership documents remain restricted and must never be published to the customer-facing website. Staff permissions must not expose confidential acquisition costs or profitability data.

## Implementation and release boundary

The portal contains working application routes and server-side business scoping, but every workflow still requires build, database, permission and end-to-end verification before it is treated as production-ready. In particular, verify the central sign-in, Group Owner access to all five workspaces, each business administrator's restricted access, Autos inventory/media/sales/finance operations and all customer-facing publication boundaries.

Do not activate paid services or change the production database schema without explicit approval. Never commit production credentials.
