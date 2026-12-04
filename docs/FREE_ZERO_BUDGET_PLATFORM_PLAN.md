# Zero-budget platform backend decision

## Current Neon project

Use the newly connected Neon account `youandimanagements@gmail.com` and its existing project **You & I Group Platform**.

- Organization: `org-proud-rice-37958937` (Free plan)
- Project: `sparkling-poetry-65873586`
- Default branch: `production` (`br-lingering-credit-bd8299cr`)
- Region: `aws-us-east-2` (Ohio), PostgreSQL 18
- Branch logical-size cap: 1 GiB
- Current observed compute, storage, written data, and transfer usage: zero at the time of inspection
- Neon Auth is already provisioned. Email/password sign-in is enabled; public sign-up is disabled; email verification is required. Localhost is allowed; no production domain is trusted yet.
- Auth application name and Neon project name are both set to **You & I Group Platform**.
- Project default compute autoscaling maximum was reduced from 2 CU to 1 CU. Neon rejected changing the suspend interval on this account; the reported suspend timeout remains 0. Do not claim that scale-to-zero/autosuspend is configured.
- No custom domain is connected.

## Database and migration findings

- The database currently has only Neon Auth's internal tables in the `neon_auth` schema. There are no application tables in `public` yet.
- The repository Prisma schema is substantial and includes the five-business platform, inventory, finance, orders, CRM, attachments, and Structural workflows.
- The checked-in migration directory currently contains additive feature migrations (Management, finance, inventory, customer tracking, attachments, Structural procurement, etc.). The first checked-in migration already references `public.Business`, and later migrations reference core tables such as `public.User`.
- There is no baseline/initial migration in `prisma/migrations` that creates the core Prisma schema. Therefore, running the existing migration folder against this clean project would fail or leave an incomplete database.
- Do not apply the existing migration folder as-is. First generate and review a complete baseline migration from the current Prisma schema, then reconcile it with the additive migrations so the full migration history can bootstrap a clean database in order.
- No application schema, seed data, users, business accounts, or customer data has been written to this Neon project.

## Application integration

- The development source remains on Git branch `unified-admin-enhancement`; do not touch `main` or `official-site-clone`.
- The private admin application already uses Neon Auth via `NEON_AUTH_BASE_URL`, a cookie secret, and a PostgreSQL `DATABASE_URL`. Its same-origin auth proxy blocks public email/anonymous sign-up.
- The new project's Neon Auth base URL is available from Neon, but its privileged database connection string must remain secret and must never be committed to Git or pasted into chat.
- Do not change Railway production variables or deploy this project to production yet. A development-only environment must be deliberately established and verified first.
- The Group Owner identity and five dedicated business login identities have not been provisioned. Do not invent their email addresses or passwords.
- Do not connect the custom domain until the platform is complete and the user approves that step.

## Safe next steps

1. Generate a complete Prisma baseline migration from the repository's current schema without connecting it to production.
2. Review and order the baseline and all existing additive migrations; validate the result against a disposable Neon branch before applying anything to the default branch.
3. Verify authentication against the new Neon Auth base URL in a development environment, with no public self-registration.
4. Configure secure private file storage only after verifying a genuinely free option and its limits. Do not assume video storage or large uploads are free.
5. Build and test the five differentiated business workspaces, Group Owner controls, finance, inventory, customer tracking, and secure attachments before deployment.
6. Keep payment gateway activation, custom domain connection, and production cutover until the full platform is complete and explicitly approved.

## Cost and safety rules

- Stay on the Free plan. No upgrades, payment methods, paid add-ons, paid storage, or billable external services.
- A Free plan does not mean unlimited usage. Monitor usage and stop before any upgrade or paid action is required.
- The account currently does not permit changing the project's suspend interval. Treat compute consumption cautiously and avoid unnecessary database wake-ups.
- Do not delete or alter any old Neon account, project, branch, or existing production data.
- Do not apply schema changes to the default branch until the complete migration chain has been tested on an isolated branch.
- All work remains on `unified-admin-enhancement`; production branches and official website branches remain untouched.
