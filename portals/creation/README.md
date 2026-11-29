# You & I Creation private portal

This is a separate Next.js application. Deploy it as a new Netlify site with base directory `portals/creation`, build command `npm run build`, and publish directory `.next` (Netlify Next.js runtime/plugin).

Required Netlify environment variables:
- `NEON_AUTH_BASE_URL`: the production Neon Auth URL for the existing `you_i_group` database branch.
- `NEON_AUTH_COOKIE_SECRET`: a newly generated random secret of at least 32 characters. Keep it private and unique to this portal.
- `CREATION_ADMIN_EMAILS`: comma-separated allowlist of approved Creation administrator emails.

Do not copy the public app's DATABASE_URL into browser variables. The portal currently provides the authentication and administrator-allowlist foundation only. Do not treat it as production-ready until Netlify deployment, login/session tests, and business-scoped database authorisation have passed.
