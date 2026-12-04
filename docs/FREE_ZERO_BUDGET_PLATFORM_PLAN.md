# Zero-budget platform backend decision

## Current direction

The user clarified that creating a fresh Neon project is acceptable. Prefer the already-existing second Neon project `you-i-group-commerce` rather than creating a third project. It is on the connected Neon account's `free_v3` plan, in `aws-eu-central-1`, with a `production` branch and Neon Auth already provisioned.

Do not upgrade the Neon plan, add paid services, or trigger charges. The custom domain remains disconnected until the user says the platform is complete.

## What was verified (read-only)

- Neon account has two projects: `you-i-group-platform` (`old-sound-94481473`) and `you-i-group-commerce` (`small-wind-57113465`).
- The newer `you-i-group-commerce` project has production branch `br-still-cloud-bg3q7gbm`, PostgreSQL 17, 1 GiB branch logical-size cap, and 0.25–1 CU autoscaling.
- The newer project is on `free_v3`; reported monthly project usage so far is approximately 15.7 active compute hours and 50 MB data transfer. This is a usage snapshot, not a guarantee of remaining quota or future charges.
- Neon Auth is already enabled on the newer project's production branch. Email/password sign-in is enabled, public sign-up is disabled, and email verification is required.
- The newer project's database `you_i_group` already contains the five Business rows and 4 Product rows, but User, Customer, Order, ServiceRequest, and AuditLog tables currently have zero rows.
- The database contains a subset of the platform's older schema. It does not yet have the new migrations created on the Git branch; `_prisma_migrations` was not present.
- The old `you-i-group-platform` project reports substantially higher data transfer usage (about 11.3 GB) than the newer project. Do not keep using it as the first choice for new development until the quota issue is understood.
- No data was modified by these checks.

## Safe next steps

1. Treat `you-i-group-commerce` as the candidate development database; do not point production traffic to it yet.
2. Before applying anything, inspect and compare its current schema with the repository Prisma schema and migration history. Make a recoverable branch/snapshot and verify the restore path.
3. Use the existing Neon Auth configuration on this project only after confirming the app's trusted origins, email verification flow, and quota. The Group Owner account and five business logins have not been provisioned.
4. Update the private admin app to use this project's Neon Auth base URL and PostgreSQL connection. Do not copy credentials into source control or chat.
5. Apply the repository's additive migrations only to a disposable preview branch first. Test schema compatibility and the core workflows there before any change to the project's production branch.
6. Configure file uploads only after checking an available free/private storage option and its hard limits. Do not assume Neon Object Storage or large video uploads are included in the free plan.
7. Keep the custom domain disconnected and do not deploy or switch production until the user confirms the platform is finished.

## Cost and safety rules

- Stay on the existing free plan. No upgrades, paid add-ons, payment method, or paid storage.
- Free-plan quotas and policies can change. Stop safely when a quota is reached; never auto-upgrade.
- Do not delete either existing Neon project or any branch.
- Do not migrate or overwrite existing records without a verified backup and tested import.
- Continue all code work on `unified-admin-enhancement`; do not touch `main` or `official-site-clone`.
- This is a read-only assessment and plan update. No auth accounts, schema migrations, app environment variables, or deployments have been changed.