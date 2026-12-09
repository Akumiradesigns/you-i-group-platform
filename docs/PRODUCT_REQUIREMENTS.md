# YOU & I GROUP PLATFORM — APPROVED PRODUCT REQUIREMENTS

## Platform structure
One central group gateway with five dedicated business environments, backed by a shared platform and database. Existing live website and old repository are reference-only and must not be modified.

## Businesses
1. YOU & I CREATION — interior design, decoration, renovation and interior products.
2. YOU & I MANAGEMENT — talent management/representation, PR, brand management, marketing, promotions and digital media.
3. SWEEP FEET CLEANING SERVICES — residential/commercial cleaning, deep cleaning, chair/upholstery washing, post-construction cleaning, fumigation and cleaning products.
4. YOU & I AUTOS — vehicle sales, sourcing and supply only. No vehicle repair service.
5. STRUCTURAL — civil engineering, construction, building projects, project management and property development.

## Shared customer accounts
- Provide one customer account across the group; customers should not need separate logins for each business.
- Customers can register, sign in, securely manage their profile and contact details, and view their relevant account and order information.
- A customer's account is shared across the platform, but each order, service request and conversation remains associated with the business that received it.
- Preserve guest checkout and guest order tracking for customers who do not wish to register. Guest tracking must verify the order reference with the associated phone/email (OTP or equivalent).
- Keep the customer portal focused on account details, orders, service requests/bookings and relevant project progress. Do not build a broad CRM dashboard.

## Commerce and order management
- Product catalogues, product detail, cart, quantity changes, checkout and order tracking must remain in the app. Product orders must not be diverted to WhatsApp.
- Keep carts separated by business. A checkout must create correctly scoped business orders; do not combine orders from different businesses into one business-admin order.
- Each business admin can receive, review, process and update only that business's orders. The Group Owner can oversee orders across all businesses.
- Customers can see their own order history and status updates across the group, without seeing another customer's data or internal business notes.
- Validate inventory and prices on the server at checkout. Store order-item name, SKU and unit-price snapshots so historical receipts remain accurate.
- Support the agreed order lifecycle, including confirmation, processing, dispatch, delivery/completion and cancellation where applicable. Do not mark an order paid without verified payment confirmation.

## Delivery information and fulfilment
- Collect the delivery contact and address information needed for the order during checkout.
- Associate delivery details with the relevant order and make them available only to the customer and authorised staff of the business fulfilling that order, plus the Group Owner where permitted.
- Each business manages its own fulfilment arrangements, delivery fees, dispatch process and customer communication. The platform records and communicates those arrangements; it does not promise a group-wide delivery fleet or live courier tracking unless separately implemented and approved.
- Support delivery status updates when the business records them.

## Customer notifications
- Provide customer-facing notifications for relevant account and order events, including order receipt/confirmation, processing, dispatch, delivery/completion and material status changes.
- Notifications must be tied to the correct customer and originating business. Business admins can communicate only about their own business's orders; Group Owner oversight remains group-wide.
- Support relevant service-request, booking and customer-visible project updates as those workflows are implemented.
- Keep notification channels configurable. Do not activate paid SMS, email or push providers without explicit approval; in-app notifications can be implemented as the baseline.

## Services and projects
A service enquiry starts with inspection or consultation scheduling through that business's own WhatsApp channel. An inspection/assessment precedes quotation. Customer approval and payment terms follow the quote. Do not invent prices, deposits or contract terms. Track service requests and project progress.

## Administration
- Group Administrator / Group Owner: all five businesses, business admins/staff permissions, group-wide transactions/reports, shared settings and audit monitoring.
- Individual Business Administrator: only authorised business data; own products, services, categories, content, orders, enquiries, customers and transactions.
- Enforce tenant scoping server-side. Include role-based permissions and audit logs.
- Customer account access is separate from staff/admin access. A customer account must never grant access to admin portals.

## Live support
Two-way live chat, routed to the originating business, with assignment, transfers, order context, attachments, history and escalation. WhatsApp remains a separate support channel.

## Payments and notifications
Evaluate Paystack and Flutterwave. Server-side payment verification is mandatory. Support payment references, receipts, failed-payment/refund handling and transaction dashboard. No paid gateway or hosting activation without explicit approval.

## Mobile and operations
Android and iOS apps share the backend. Include SEO metadata, analytics, backups, monitoring, security checks and dedicated enquiry routes. First ten business email accounts and one-year complimentary maintenance require scope and provider terms to be confirmed. Hosting, email and gateway costs remain separate budget lines.

## Data and secrets
Never commit production credentials. Use environment variables. Store payment and customer data securely, minimize personal data collection, and protect guest tracking with verification.
