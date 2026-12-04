# Unified You & I Group Administration System

## Product direction

Build one secure administration portal for You & I Group of Companies, backed by one shared PostgreSQL database and one shared file-storage service. The portal has a group-wide overview and five business workspaces. Each workspace has its own navigation, terminology, records, workflows, and permissions; business data remains tenant-scoped.

This replaces the current deployment pattern of separate business admin sites. The existing business-specific code is treated as reusable functionality to be consolidated, not discarded.

## Businesses and workspace scope

### You & I Creation
Interior design, decoration, renovation, and interior products.
- Product catalogue, variants, unlimited admin-managed stock quantities, stock movement ledger, restocking, adjustments, suppliers, and low-stock reporting.
- Client profiles, quotations, invoices, receipts, sales, partial payments, credit balances, and transaction history.
- Design/renovation projects, milestones, budgets, materials, labour, project costs, and profitability.
- Upload product imagery, design concepts, project/site images and videos, quotations, invoices, and documents.

### You & I Management
Talent management, representation, PR, marketing, branding, and digital media.
- Talent profiles and representation agreements.
- Brand/client CRM, enquiries, bookings, campaigns, schedules, deliverables, contracts, and approvals.
- Fees, deposits, instalments, receivables, expenses, talent payouts, and campaign profitability.
- Upload talent media, portfolios, campaign assets, deliverable evidence, contracts, and documents.

### Sweep Feet Cleaning Services
Residential/commercial cleaning, deep cleaning, post-construction cleaning, chair washing, and fumigation.
- Enquiries, inspections, quotations, bookings, schedules, job cards, staff assignments, checklists, and completion evidence.
- Chemicals, machines, equipment, consumables, supplier records, stock usage, and restocking.
- Client records, invoices, receipts, deposits, balances, expenses, and job profitability.
- Upload before/after photos, videos, inspection reports, job evidence, invoices, and documents.

### You & I Autos
Vehicle sourcing, sales, and supply (not vehicle repair).
- Vehicle stock, acquisition cost, landed/preparation costs where applicable, asking/sale price, status, and complete stock history.
- Enquiries, customer CRM, reservations, sales, payment schedules, receipts, commissions, and expenses.
- Upload vehicle photos, walkaround videos, inspection reports, ownership papers, invoices, and transaction documents.

### Structural
Civil engineering, construction, building projects, project management, and property development.
- Project pipeline, client briefs, site inspections, estimates, quotations, contracts, schedules, milestones, and progress.
- Materials, suppliers, labour/subcontractors, equipment, procurement, usage, and project cost tracking.
- Payment certificates/milestones, deposits, receivables, expenses, and project profitability.
- Upload drawings, plans, site photos/videos, reports, contracts, invoices, and other project files.

## Group-wide controls

- One login and one portal entry point, with a business switcher.
- Group Owner/Group Admin can view all businesses; business users are restricted to assigned business scopes and permissions.
- Enforce tenant scope in server-side data access. Never trust a business ID supplied only by the browser.
- Shared customer/contact identity can be linked across businesses while each business retains its own transaction history and visibility rules.
- Shared finance conventions: amounts stored as integer kobo for NGN; distinguish invoiced/sold amounts, cash actually received, outstanding receivables/credit, refunds, direct costs, expenses, gross profit, and net profit.
- Date-filtered daily, monthly, quarterly, and yearly reporting, with export/print support.
- Auditable edits to money, stock, customer records, and uploaded files.
- One shared upload service with business-scoped permissions, record links, previews, metadata, and deletion/replacement audit history. All five workspaces support images, video, and documents according to business needs.
- Mobile-first responsive interface suitable for use from a phone.

## Customer orders, tracking, and WhatsApp alerts

- New order/service submissions require exactly three customer details: full name, phone number, and address. Email and a separate WhatsApp number are not required.
- Each business has its own customer-visible order/service status workflow and tracking view. Internal notes and financial/admin data are never exposed to customers.
- On successful order/service creation, enqueue an automatic WhatsApp alert to that specific business's configured WhatsApp notification number. Include customer name, phone, address, reference, and order/service summary.
- Use an idempotent transactional outbox and the official WhatsApp Business Platform or approved provider. Keep delivery state and retries visible in admin.
- Configure and verify each business number separately. Do not activate provider credentials or paid messaging until the Group Owner approves the provider and charges.
- The existing Business.whatsappNumber field is only a configuration starting point, not proof of provider connectivity.
- Detailed behavior and acceptance criteria: docs/ORDER_TRACKING_AND_WHATSAPP_NOTIFICATIONS.md.

## Implementation sequence

1. **Foundation and safety:** preserve current public website and original branches; create this work on a dedicated development branch. Inventory current schemas, APIs, auth, storage, and route behavior. Do not run production migrations or alter production data.
2. **Single portal shell:** consolidate login, group overview, business switcher, role-aware navigation, and business context into one admin deployment.
3. **Shared data foundation:** add additive, reversible migrations for stock movements, expenses, receivables/credit, suppliers, project/job costing, record attachments, and audit history. Backfill only where mapping is unambiguous; retain legacy records.
4. **Shared uploads:** replace provider-specific upload implementations with one configured object-storage adapter and record-level attachment metadata. Do not expose private documents through public URLs.
5. **Business workspaces:** migrate and complete Creation, Management, Sweep Feet, Autos, and Structural workflows using the existing features as a base.
6. **Finance and reports:** reconcile legacy payments and orders; introduce ledgers and reports that distinguish revenue, collections, credit, costs, expenses, and profit.
7. **Verification:** automated tests for authentication, role permissions, tenant isolation, stock adjustments, payment arithmetic, upload access, and reporting. Test migrations against an isolated database branch before production.
8. **Cutover:** deploy privately, verify with the owner, then migrate traffic only after approval. Do not delete or overwrite legacy portals until the consolidated portal is verified.

## Current implementation evidence

The existing repository already contains:
- Creation product/variant administration and a finance API foundation.
- Management talent, client, booking, contract, and payment models and APIs.
- Sweep Feet service-request, product, order, and customer workspace foundations.
- Autos vehicle, customer, sales, finance, and S3-compatible presigned upload foundations.
- Shared Business, Customer, Product, Order, ServiceRequest, Payment, Conversation, ProjectUpdate, and AuditLog models.

Known gaps from the source audit:
- Upload code is provider-specific and inconsistent; Creation currently uses Vercel Blob while Autos uses S3-compatible storage.
- Management's contract document is a URL field, not a complete shared attachment workflow.
- Sweep Feet uploads are not yet a full job/inspection attachment system.
- Structural lacks a dedicated complete admin workspace.
- Finance and stock ledgers are not consistent across businesses; the existing general Payment model does not cover all manual expenses, credit, supplier balances, or cost accounting.
- Autos uses legacy SQL table names alongside Prisma-managed models and needs a controlled reconciliation plan.
- Existing business-admin dashboard configuration is tied to one `PORTAL_BUSINESS_SLUG`; consolidation must remove this deployment-per-business dependency without weakening tenant checks.

## Non-negotiable safety rules

- Do not modify `main`, `official-site-clone`, or the official public website.
- Do not run migrations, seed data, or destructive database operations against the production database during development.
- Do not invent existing business data or financial balances.
- Do not cap stock quantities; every product and variant stock level remains editable by authorised admins.
- Do not expose the admin portal publicly until authentication, authorization, and tenant-isolation tests pass.
- Do not activate a paid storage provider or other paid service without explicit approval.

## Work completed on `unified-admin-enhancement`

- Added `portals/business-admin/lib/auth/business-access.ts`, a shared server-side access resolver.
- Group-wide access is granted only through the explicit `PORTAL_GROUP_ADMIN_EMAILS` allowlist.
- All other authenticated users must have an active internal User record and an active BusinessMembership for each business they can access.
- Business IDs, roles, and permissions are resolved from the server session and database; browser-provided business IDs are not treated as authorization.
- This helper is a foundation and is not yet wired into every existing route. Existing endpoints still contain legacy single-business checks and must be migrated before the unified portal is considered ready.
- No database migration, seed, production data change, or deployment was performed.

## Unified portal implementation progress

The following development changes have now been committed on `unified-admin-enhancement`:

- Added a server-side access resolver that identifies the signed-in account and returns only active business memberships. The Group Admin allowlist is separate from ordinary business-user access.
- Replaced the old one-business dashboard with a group overview and business workspace selector. The selected business is checked against the authenticated account's accessible business list; an unauthorised slug is rejected.
- The dashboard displays available counts for enquiries, orders, customers, conversations, products, vehicles, Management records, and project updates. It does not invent financial totals.
- Connected the existing Management and Sweep Feet workspace pages and their principal data APIs to the shared membership resolver, including talent, Management records, Sweep Feet services/products/orders, Sweep Feet finance, and Sweep Feet product-image upload signing.
- Sweep Feet upload object keys now include the verified business ID to avoid cross-business key collisions.
- Updated sign-in wording for group-wide administration.

### Remaining before this is usable as the finished group admin

- The new access helper must be applied to every remaining route and server action, including any Autos and Creation APIs.
- The Neon Auth identity to internal `User` membership mapping must be validated using real provisioned accounts. Ordinary users without a matching active membership are intentionally denied.
- The business-specific module pages currently connected are Management and Sweep Feet. Creation, Autos, and Structural still need their own workflows brought into this portal.
- Existing upload providers must be consolidated and private document access verified. The current Sweep Feet signed-upload flow remains tied to its existing S3-compatible environment configuration.
- Automated type-check/build and tenant-isolation tests are still required. No successful build is claimed here.
- No database migrations, production data changes, production deployment, or paid-service activation have occurred.

## Dedicated business login model

- Each of the five businesses has exactly one dedicated shared login email and password, provisioned for that business in the configured Neon Auth identity service.
- The Group Owner has a separate login identity and receives cross-business access only through the server-side `PORTAL_GROUP_ADMIN_EMAILS` allowlist.
- Each non-Group-Owner authenticated email must map to exactly one active internal `User` record and exactly one active `BusinessMembership`. The server rejects an ordinary login with zero or multiple business memberships.
- The internal membership determines the single business workspace and role. The browser cannot select or override a business identity.
- Do not put passwords in the repository, source code, environment documentation, or chat. Provision/reset passwords through the authentication provider's secure account-management and recovery flow. Do not enable public self-registration.
- Shared business credentials mean activity attribution is to the business login, not to an individual staff member. If individual accountability becomes necessary later, add named staff identities as a separately approved change.
- The five business email addresses and Group Owner email must be supplied/configured securely by the account owner before account provisioning. No credentials are assumed or invented by this implementation.


## Shared private attachments — implementation foundation

- Added the `BusinessAttachment` metadata model and additive migration `20261204270000_business_attachments`.
- Added `portals/business-admin/app/api/attachments/route.ts` as a shared API for all business workspaces. It resolves the signed-in account through `getBusinessForSlug()`; ordinary business logins are restricted to their one assigned business and the Group Owner uses the server-side allowlist.
- Uploads use short-lived signed object-storage URLs. Supported types are JPEG, PNG, WEBP, AVIF, MP4, MOV, WEBM and PDF, with per-type size limits. Object keys are namespaced by the resolved business ID.
- The completion step checks the stored object's size, MIME type and business metadata before recording it. File metadata and an audit event are written together. Download links are short-lived signed URLs; the API does not return public object URLs or raw storage keys in list responses.
- Storage is opt-in through `GROUP_UPLOAD_*` settings (with existing S3-compatible credentials as fallback). No provider, bucket, paid service, or environment variable was activated or changed by this source update.
- Record-type and record-ID metadata can be supplied, but the current API does not yet validate that the referenced business record exists. Business workspace UI integration, attachment deletion/replacement audit, orphan cleanup, and a private-storage deployment test remain release work.
- The migration has not been applied and the storage configuration has not been tested. This is source implementation only; no deployment or production data change was performed.


## Sweep Feet service-record attachments

- Added a multi-file attachment panel to each existing Sweep Feet service enquiry/inspection record. Staff can attach multiple inspection photos, before-and-after images, videos and PDF documents from a phone.
- The panel is loaded on demand when opened, rather than fetching files for every service card immediately.
- Uploads use the shared private attachment API and are linked to the service record ID. The API validates that the linked ServiceRequest belongs to the authenticated business both before issuing an upload URL and before recording the completed upload.
- The API now returns the exact signed PUT headers required by the object-storage upload request.
- Existing file types and per-file limits apply: images up to 15 MB, videos up to 200 MB, PDFs up to 30 MB.
- Storage configuration and bucket CORS are not yet verified. If shared storage is not configured, the interface will show the API error and no file can be uploaded. No paid storage was enabled.
- The attachment UI currently covers Sweep Feet service enquiries/inspections. Creation project records, Management campaigns/talents, Autos vehicles and Structural projects still need their own business-specific attachment panels.
- No migration was applied, no build/test was run, and no deployment occurred.


## Login provisioning and first-owner setup

The unified admin uses the existing Neon Managed Auth integration (`@neondatabase/auth`) for email/password sign-in. The app's internal `User` and `BusinessMembership` records are an authorization mapping only; they do not hold or authenticate the actual password.

### Required account arrangement

- One Group Owner identity, explicitly allowlisted through `PORTAL_GROUP_ADMIN_EMAILS`.
- One separate email/password identity assigned to each of the five businesses.
- Each business identity receives exactly one `BUSINESS_ADMIN` membership. The Group Owner receives cross-business access only through the server-side allowlist.
- Public self-registration is blocked at the app's same-origin auth proxy. Accounts are created or linked through the Group Owner provisioning workflow.
- The Group Owner page is `/dashboard/access`. It can create a new Neon Auth email/password identity or link an existing Neon Auth identity to one business. New passwords are submitted directly to Neon Auth and are not stored in the app's internal User table or returned to the browser after provisioning.
- The internal `User.passwordHash` field is populated with an opaque non-password marker for compatibility with the legacy schema. Neon Auth remains the only password verifier for the unified portal.
- Existing Neon Auth accounts can be linked only by the Group Owner. A user already assigned to any business cannot be assigned a second business login.

### First-owner bootstrap dependency

The Group Owner must exist before the Group Owner provisioning page can be used. First create the Group Owner identity in the correct Neon Auth branch, then set `PORTAL_GROUP_ADMIN_EMAILS` to that exact email on the unified admin deployment. Set `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, and the matching `DATABASE_URL` for the same branch. After the Group Owner signs in, use `/dashboard/access` to provision the five business identities.

Do not bootstrap the first owner through an unauthenticated public setup page. Do not put passwords or provider secrets in chat, source control, logs, or the business database. The Group Owner should enter each new business password directly into the private provisioning page; if an email already has a Neon Auth account, leave the password field blank and link it.

### Current readiness and limitations

- Sign-in UI, server-side membership checks, a Group Owner-only login setup page, and a Group Owner-only provisioning API are present on `unified-admin-enhancement`.
- The auth proxy rejects same-origin public email/anonymous sign-up requests. The managed provider's own direct API configuration must also be checked before production cutover; no claim is made that provider-level sign-up has been disabled.
- Actual Group Owner and five business identities have **not** been created or assigned yet.
- Neon project auth settings could not be read during this development pass because the connected Neon project returned a quota-exceeded response. No upgrade was requested or performed.
- The production database branch and auth configuration have not been modified. The deployment environment variables have not been set or verified.
- The login setup API and page have not been built or runtime-tested. No database migration, build, automated test, or deployment has been run.
