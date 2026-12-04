# Unified Administration Gap Audit

Branch: `unified-admin-enhancement`

This audit records what is present in the repository and what remains before the unified administration portal can be treated as production-ready. It is based on source inspection, not a live-database or deployment test.

## Current shared portal foundation

- The private `portals/business-admin` Next.js application has a single sign-in middleware and a dashboard.
- `getBusinessAccess()` derives the signed-in email from the Neon Auth server session and resolves active business access from the database. The Group Owner allowlist is server-side; ordinary users require an active `User` and `BusinessMembership`.
- The dashboard lists the businesses the signed-in user can access and validates a requested business slug against that server-resolved list.
- Management and Sweep Feet pages and API routes resolve their business IDs on the server. API queries scope records by that resolved business ID rather than accepting a browser-supplied business ID.
- The shared Prisma schema already includes businesses, memberships, products, product variants, customers, orders, service requests, payments, conversations, audit logs, vehicles and Management-specific records.

## Business-by-business status

### You & I Creation

Present in the repository: a separate Creation portal with product/variant administration, product images and stock fields.

Still required for the unified portal:
- Move or securely integrate the Creation workflows into the shared private portal.
- Add stock movement history for receipts, adjustments, returns, damage and sales.
- Preserve product and variant identity when stock is edited; never silently replace variants as a way of updating stock.
- Complete supplier records, client credit/receivables, project budgets, materials, labour and project profitability.
- Connect project and design media/document uploads to the shared attachment service.

### You & I Management

Present in the shared portal: talent, client/brand, booking/campaign, contract and payment records with business-scoped API access.

Still required:
- Contract and campaign file uploads rather than URL-only document fields.
- Deliverable tracking, review/approval states and campaign media attachments.
- Expense, payout and profitability records and reconciled monthly reports.
- Consistent audit history for record changes.

### Sweep Feet Cleaning Services

Present in the shared portal: service enquiries, cleaning product records, product images, variants, orders, customers, inspections and a finance navigation entry.

Still required:
- Complete job cards, staff assignment/scheduling, checklists and completion evidence.
- Track consumable and chemical usage against jobs, in addition to stock-on-hand.
- Complete expenses, supplier purchases, customer balances and job-level profitability.
- Shared uploads for inspection reports, before/after photos and videos.
- Protect inventory history when products or variants are edited. The current product update path deletes and recreates variants, which can break traceability.

### You & I Autos

Present in the repository: a separate Autos portal with vehicle records, customers, sales/finance foundations and S3-compatible upload foundations.

Still required:
- Integrate the Autos workspace into the same private portal and central business switcher.
- Verify the complete upload lifecycle for vehicle images, videos and documents.
- Complete vehicle acquisition/preparation costs, customer credit, expenses and vehicle-level margin reporting.
- Reconcile the legacy SQL table naming with the shared Prisma data model without losing records.

### Structural

Present in the repository: public service-request/project-update foundations.

Still required:
- A dedicated Structural administration workspace in the shared portal.
- Project, client, inspection, quotation, contract, schedule, milestone and progress management.
- Materials, supplier, labour, subcontractor and equipment costing.
- Payment schedules, receivables, expenses and project profitability.
- Uploads for drawings, plans, reports, site photos/videos and contracts.

## Customer order tracking and WhatsApp notification audit

Existing foundation discovered:
- Core Order records already store customer name, phone, and optional delivery address. ServiceRequest stores customer name and phone but currently has no address column.
- A public customer tracking endpoint already supports matching an order/service reference with the customer's phone number. It currently returns basic status and record details; rate limiting/stronger verification and customer-visible progress history need review.
- Sweep Feet admin already lists orders and allows order status changes within its business scope.
- Business has an optional whatsappNumber field, but there is no verified Group Owner configuration workflow, WhatsApp provider integration, notification outbox, delivery status, or retry interface.
- The public service-request POST endpoint currently accepts an optional email and does not require or save an address. This conflicts with the agreed three-field-only customer requirement and must be corrected before release.
- No claim is made that WhatsApp alerts are currently being sent.

Required implementation work:
- Require only full name, phone number, and address for new customer order/service submissions; preserve historical records without destructive backfills.
- Add a customer address field for service requests and ensure the order delivery/service address is required for new submissions.
- Build customer-visible, business-specific status/progress updates while keeping internal notes private.
- Add per-business Group Owner WhatsApp number configuration and verification.
- Add an idempotent transactional notification outbox, official WhatsApp Business provider adapter, secure server-side credentials, delivery status, and retry handling.
- Enable live sending only after the owner approves the provider/costs and each business recipient/template is tested.

Detailed acceptance criteria: docs/ORDER_TRACKING_AND_WHATSAPP_NOTIFICATIONS.md.

## Cross-business gaps

- Customer records are currently global in the Prisma schema. The admin UI derives business-specific customers through linked orders and service requests; a durable customer/business relationship and deduplication policy are still needed.
- The general Payment model is designed around checkout/provider payments. It is not a complete accounting ledger for credit sales, repayments, expenses, supplier payments, talent payouts or project costs.
- Management payment amounts use Decimal while core commerce amounts use integer kobo. Financial reporting needs a consistent currency-safe representation and explicit conversion rules.
- Upload implementations differ across portals/providers. A single configurable storage adapter and business-scoped attachment metadata are required before consolidation.
- A shared dashboard does not itself make every business workflow unified. Each business must retain its own navigation, terminology, permissions and operational modules.
- Reports must distinguish invoiced/revenue amounts from cash actually received, and credit outstanding from credit repayments collected.
- All write paths need consistent audit events and server-side role checks, not just page-level access checks.

## Safety and release gates

1. Keep all changes on `unified-admin-enhancement`; do not modify `main` or `official-site-clone`.
2. Do not run migrations, seeds or data mutations against the production database during implementation.
3. Design additive migrations only after reviewing existing migrations and legacy SQL tables; test them against an isolated database first.
4. Do not deploy the consolidated portal until authentication mapping, tenant isolation, upload permissions, and business-specific access tests pass.
5. Do not enable paid storage, payment, email or hosting services without explicit approval.
6. Keep stock quantities admin-editable without hardcoded caps; derive customer-facing stock status from current inventory.

## Verification status

This is a source-code audit only. It does not claim that the database is reachable, migrations are applied, uploads work in production, or any new portal deployment is live.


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


## Cross-business attachment coverage — scope confirmed for all five businesses

The user has confirmed that file and media handling must cover every business, not Sweep Feet alone.

- Shared private attachment API supports tenant-scoped ServiceRequest, Product, Order, ManagementTalent, ManagementClient, ManagementBooking and ManagementContract records. It also has a tenant-specific Vehicle ownership check for the legacy Autos vehicle table.
- Sweep Feet service enquiries/inspection records now have a multiple-file upload panel.
- Management client, campaign/booking, contract and talent records now have multiple-file attachment panels.
- Autos already has a vehicle/customer document register and supports multiple vehicle photos/videos in its vehicle editor. Those existing workflows remain in place; migration to the shared attachment store is not yet completed.
- Creation already supports up to ten product pictures. A project/site media panel and a shared-store integration for its separate portal remain outstanding.
- Structural still needs its own admin-side project/inspection record UI and attachment panel. ServiceRequest is an allowed shared attachment record type, but this alone does not mean Structural's admin workflow is complete.
- The shared attachment store requires credentials, bucket CORS, deployment and upload/download verification. No paid storage has been enabled.
- This work is not yet deployed; no migrations or builds/tests have been run.


## Autos ownership-document privacy requirement

- Vehicle ownership, registration, customs/clearing, insurance and identity documents are internal Autos records only. They must never be included in public vehicle catalogue responses, customer listings, public media galleries, customer tracking or customer download links.
- The Autos document register API is authenticated against the configured Autos admin allowlist. Its GET response no longer returns the stored object URL; it creates a five-minute signed download URL for the authenticated admin session.
- Public vehicle catalogue API returns only approved vehicle fields and vehicle gallery images from the public catalogue model; it does not query the Autos document register.
- The Autos document upload bucket must be configured with private object access (no public-read ACL or public bucket policy). This storage policy still needs deployment-time verification; signed admin URLs alone do not prove the bucket is private.
- This source change has not been deployed or security-tested against the live bucket.


## You & I Creation — interior service photos and videos

- The Creation workspace must let authorised Creation administrators upload multiple photos and videos against an interior design, decoration, renovation or other service/project record whenever useful.
- This includes before-and-after photos, room/interior images, site progress photos, walkthrough videos, completed-work portfolio media and supporting project files.
- Uploads must work from mobile devices and use the shared private attachment store, scoped to the Creation business and the specific project/service record.
- Uploaded media is private to the business by default. A separate explicit approval/publish action is required before selected portfolio media can appear on the public customer-facing website. Ownership, customer personal, quotation, contract and other confidential documents must never be published as portfolio media.
- Creation already supports up to ten product photos; this requirement is additional project/service media, not a replacement for product galleries.
- The Creation project/service attachment interface and shared-storage integration remain implementation work; this requirement is recorded as part of the five-business scope.


## You & I Creation — private interior service media manager

- Added a Creation-only media workspace at `/dashboard/creation-media`, linked from the Creation business workspace.
- The page resolves the signed-in account's Creation business access on the server and lists only that business's service request records.
- Each service/project record supports multiple image, video and PDF attachments through the shared private attachment API. The uploader supports phone file selection and the shared per-file size limits.
- Uploads are associated with the exact Creation `ServiceRequest` ID. The shared API verifies that the linked record belongs to the authenticated Creation business before issuing upload URLs and before registering completed files.
- The interface describes the media as private. It does not publish attachments to the public website or create customer download links. Any future portfolio publishing must be a separate, explicit approval workflow.
- This is source implementation only. Shared storage credentials, bucket CORS, database migration, build/test, and deployment remain unverified. The existing separate Creation portal has not been merged into the shared portal by this change.


## Structural project workspace — initial administration added

- Added a Structural-only project page inside the shared private administration portal. It resolves the Structural business from the authenticated session and does not accept a browser-supplied business ID.
- The workspace lists Structural service/project enquiries with customer contact and site address, project reference, description and current service-request status.
- Authorised Structural administrators can record dated progress updates and choose whether each update is customer-visible or internal-only. Each update and its audit event are written in one SQL statement.
- The workspace supports multiple private attachments per project through the shared attachment API: drawings, plans, reports, contracts, site photos and videos. The shared API verifies that the linked ServiceRequest belongs to the resolved Structural business.
- Staff-role accounts are blocked from writing project progress updates by the new API. Group Owner and business administrators can manage the records.
- This is an initial project/enquiry workspace, not the complete civil engineering project-management suite. Quotations, contracts, milestones, schedules, procurement, supplier/labour costing, project budgets, payment certificates and profitability reporting remain outstanding.
- The shared storage bucket and CORS, database migrations, builds, tests and deployment have not been verified. Files cannot be uploaded until private storage is configured; no paid service was activated.


### Structural quotation and inspection controls — initial phase

- Added project status updates using the existing ServiceRequest status lifecycle.
- Added inspection date/time scheduling on the project record.
- Added quotation amount in NGN (stored in the existing quotationKobo field) and quotation scope/notes.
- Each project-detail update writes an AuditLog record atomically with the update.
- The page continues to distinguish internal quotation notes from customer-visible progress updates. Quotation amount and notes are not added to the public tracking response.
- This is a first-stage quotation record, not a full itemised bill of quantities or contract-generation workflow. Milestone scheduling, procurement, supplier/labour costing, payment certificates and project profitability remain outstanding.
- Static source readback only. No build, tests, migration or deployment has been run.


### Structural project cost register — initial phase

- Added a Structural-only cost API that verifies the selected ServiceRequest belongs to the authenticated Structural business before recording or listing costs.
- Project administrators can record direct project costs (materials/labour), supplier payments and other project expenses, including amount in NGN, description, supplier/worker, receipt reference, date and internal notes.
- Costs are stored in the shared FinanceEntry ledger and linked to the exact Structural ServiceRequest. The API writes a corresponding AuditLog record in the same SQL statement.
- The Structural project page displays recorded costs and their total for that project. This is a record of entered cost transactions only; it is not yet a verified project profit figure. Supplier payments and direct costs may overlap, and no automated double-counting reconciliation is claimed.
- Supporting receipts can be uploaded separately through the private project attachment area. The UI/API still depend on the shared private storage configuration.
- Outstanding: itemised bill of quantities, formal milestone/schedule management, procurement/stock issue workflows for Structural, subcontractor commitments, payment certificates, cost approvals/reversals, and validated project profitability.
- Static source readback only; no build, tests, database migration or deployment has been run.


### Structural project milestones and scheduling — initial phase

- Added a dedicated `ProjectMilestone` table linked to Structural service/project records, with a database check preventing an end date earlier than its start date.
- Structural administrators can add milestones with title, deliverable description, planned start and planned finish dates.
- Milestones can be updated through PLANNED, IN_PROGRESS, COMPLETED, ON_HOLD and CANCELLED states. Completion timestamps are recorded when a milestone is marked complete.
- Milestone list/create/update APIs resolve the Structural business from the authenticated server session, verify each project belongs to that business and write audit records. STAFF cannot manage milestones.
- The Structural workspace now shows milestone scheduling alongside project quotations, progress, costs and private attachments. Milestones are internal only; they are not published to customer tracking automatically.
- Existing projects are not automatically populated with guessed milestones.
- Outstanding: dependency links between milestones, Gantt/calendar view, baseline-versus-actual schedule variance, reminders, resource assignment, procurement and itemised BOQs.
- New migration `20261204280000_structural_project_milestones` has been committed but not applied. No build, automated tests or deployment have been run.


### Structural itemised Bill of Quantities (BOQ) — initial phase

- Added project-linked BOQ header and item tables. Each project starts with a draft BOQ (revision 1); existing projects are not populated with assumed quantities or rates.
- Structural administrators can add, edit and remove draft line items with item code, material/work description, unit, quantity (up to three decimal places), unit rate in NGN, calculated line total and notes.
- Monetary values are stored as integer kobo. Line totals are calculated server-side from quantity and unit rate; client-supplied totals are never trusted. The BOQ total is maintained in the database as items are added, edited or removed.
- Added a controlled workflow: DRAFT → SUBMITTED → APPROVED or REJECTED; a rejected bill can be returned to DRAFT. Item editing is locked while submitted, approved or rejected. The current first phase does not yet support creating a new revision after approval.
- Every BOQ item and status change is tenant-scoped to the authenticated Structural business and written with an audit record. STAFF cannot manage BOQs.
- BOQ estimates are not automatically converted into supplier purchase orders, inventory reservations, actual costs, customer invoices or payment requests. Approved estimate totals must not be treated as money spent or received.
- Outstanding: BOQ PDF/export, revision history, new revision workflow, supplier quotations/comparisons, procurement orders, material receipts/stock issue integration, labour resource costing, tax/contingency/overhead rules and BOQ-to-actual variance reporting.
- Migration `20261204290000_structural_bill_of_quantities` is committed but not applied. No build, automated tests or deployment have been run.


### Structural supplier quotation comparison — initial phase

- Added project-linked supplier quotation records. A quote can be attached to a specific BOQ item or entered as a general project requirement.
- Records supplier name and phone, quote reference, description, unit, quantity, unit rate, calculated total, quote date, validity date and commercial notes.
- Supports comparing multiple supplier quotations for the same BOQ line and marking a quote RECEIVED, UNDER_REVIEW, SELECTED, NOT_SELECTED or EXPIRED.
- Quote values are calculated server-side and stored in integer kobo. The API verifies the project belongs to the authenticated Structural business and, when linked, verifies the BOQ item belongs to that same project. STAFF cannot manage quotes.
- Each quote creation and status change is audited. A selected quotation is only a procurement decision record; it does not create a purchase order, commit spend, update stock or trigger a payment.
- Outstanding: supplier master directory, quote attachment uploads, purchase orders, approval limits, delivery tracking, goods receipt, stock/material issue integration, supplier invoice matching and payment reconciliation.
- Migration `20261204300000_structural_supplier_quotes` is committed but not applied. No build, automated tests or deployment have been run.


### Structural purchase orders — initial phase

- Added project-linked purchase order records and line-item snapshots.
- Structural administrators can select one or more supplier quotations marked SELECTED and create a draft purchase order. The server requires all selected quotes to belong to the same Structural project and the same supplier; selected quote rows are locked while the order is created.
- Purchase order items snapshot the quoted description, unit, quantity, unit rate and line total so later quotation changes do not rewrite an issued order.
- Added order number, supplier contact, expected delivery date, line items and total. Workflow: DRAFT → APPROVED → SENT; draft or approved orders can be cancelled.
- Purchase order creation and status changes are tenant-scoped and audited. No supplier email/WhatsApp sending, payment, stock increase or actual cost posting is triggered.
- Goods receipt, partial delivery, quantity verification, inventory/material receipt integration, supplier invoice matching, payment approvals and PO PDF export remain outstanding.
- Migration `20261204310000_structural_purchase_orders` is committed but not applied. No build, automated tests or deployment have been run.


### Structural goods receipt and partial delivery — initial phase

- Added goods receipt headers and item-level delivery records against sent purchase orders.
- Structural administrators can record receipt reference, supplier delivery note, date received, delivered quantity per purchase-order line, condition (GOOD, DAMAGED, SHORT or REJECTED) and notes.
- Supports partial deliveries across multiple receipts. The server locks the purchase order and line items, verifies every line belongs to the selected order, and rejects quantities that exceed the outstanding ordered quantity.
- The purchase order automatically moves to PARTIALLY_RECEIVED or RECEIVED as cumulative delivered quantities reach the ordered quantities. Receipt history records the authenticated business login.
- Each goods receipt and its line items, order quantity updates, purchase-order status update and audit event are committed in one database statement. No automatic stock increase, supplier payment or expense posting occurs.
- Important distinction: receipt quantities record what physically arrived; condition flags identify damaged/short/rejected goods. A separate accepted-quantity, supplier-return and replacement workflow is still needed before treating all received quantities as usable materials.
- Outstanding: receipt attachments/photos, accepted quantity and rejection resolution, return-to-supplier, replacement tracking, project material stock/issue integration, supplier invoice matching, payment approval and receipt PDF.
- Migration `20261204320000_structural_goods_receipts` is committed but not applied. No build, automated tests or deployment have been run.


### Structural goods acceptance quantities — initial phase

- Purchase-order lines now distinguish total quantity physically delivered from quantity accepted as usable.
- Every receipt line records quantity received, quantity accepted, condition and notes. Accepted quantity cannot exceed the quantity delivered on that receipt; cumulative accepted quantity cannot exceed cumulative received quantity.
- The project workspace displays ordered, received and accepted quantities. This avoids treating damaged, rejected or otherwise unaccepted materials as usable stock.
- Purchase-order completion still follows delivered quantity, not accepted quantity. A fully delivered order can therefore be RECEIVED while some quantity remains unaccepted and requires supplier resolution.
- No automatic inventory increase or expense posting is made. Material acceptance, project allocation, supplier returns/replacements and cost reconciliation remain separate controlled steps.
- Migration `20261204330000_structural_goods_acceptance` is committed but not applied. No build, automated tests or deployment have been run.


### Structural supplier returns and replacement tracking — initial phase

- Added supplier return records against a Structural purchase order. A return captures supplier, affected lines, quantities, reason, creator and resolution notes.
- Returnable quantity is limited to goods delivered but not accepted as usable, less quantities already included in other non-cancelled returns. The server locks the purchase order and affected lines before checking the remaining eligible quantity.
- Workflow: DRAFT → SENT → ACKNOWLEDGED → REPLACEMENT_PENDING or CREDIT_PENDING → CLOSED. Draft returns can be sent or cancelled; sent returns can be acknowledged or cancelled.
- Return creation and line items are committed together with an audit event. Status changes are audited and restricted to the Structural business.
- A return record does not automatically increase inventory, create a supplier credit note, create a replacement purchase order or record a refund. Replacement goods must be received and accepted through a separately recorded receipt; supplier credit must be reconciled manually in finance.
- Outstanding: attach photos/delivery evidence, supplier credit note matching, replacement order linkage, transport costs and supplier performance reporting.
- Migration `20261204340000_structural_supplier_returns` is committed but not applied. No build, automated tests or deployment have been run.
