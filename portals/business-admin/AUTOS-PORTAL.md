# You & I Autos private administration

Deploy as a separate site/project using repository root directory \`portals/business-admin\`.

Required server environment:
- NEON_AUTH_BASE_URL: Neon Auth base URL.
- NEON_AUTH_COOKIE_SECRET: unique random secret, at least 32 characters.
- DATABASE_URL: server-only connection to the isolated Autos preview database.
- PORTAL_BUSINESS_SLUG=autos.
- PORTAL_ADMIN_EMAILS: comma-separated approved Autos administrator emails.
- PORTAL_GROUP_ADMIN_EMAILS: optional group administrator allowlist.

The inventory API enforces the Autos slug and administrator allowlist on the server and scopes every record to the provisioned Autos Business row. Public registration remains disabled by the shared authentication application.

Vehicle inventory supports add, edit, archive, availability, pricing, specifications and up to 12 secure HTTPS photo URLs. Customer enquiry workflows remain a separate module to complete before production launch.

Never use the production database URL for this preview portal. Never expose database or auth secrets to browser variables.
