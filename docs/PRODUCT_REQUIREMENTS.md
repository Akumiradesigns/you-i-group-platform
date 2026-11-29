# YOU & I GROUP PLATFORM — APPROVED PRODUCT REQUIREMENTS

## Platform structure
One central group gateway with five dedicated business environments, backed by a shared platform and database. Existing live website and old repository are reference-only and must not be modified.

## Businesses
1. YOU & I CREATION — interior design, decoration, renovation and interior products.
2. YOU & I MANAGEMENT — talent management/representation, PR, brand management, marketing, promotions and digital media.
3. SWEEP FEET CLEANING SERVICES — residential/commercial cleaning, deep cleaning, chair/upholstery washing, post-construction cleaning, fumigation and cleaning products.
4. YOU & I AUTOS — vehicle sales, sourcing and supply only. No vehicle repair service.
5. STRUCTURAL — civil engineering, construction, building projects, project management and property development.

## Commerce
Product catalogues, product detail, cart, quantity changes, checkout and order tracking must remain in the app. Product orders must not be diverted to WhatsApp. Validate inventory and prices on the server at checkout. Keep carts separated by business.

## Services and projects
A service enquiry starts with inspection or consultation scheduling through that business's own WhatsApp channel. An inspection/assessment precedes quotation. Customer approval and payment terms follow the quote. Do not invent prices, deposits or contract terms. Track service requests and project progress.

## Customer access
Accounts are optional. Support guest checkout and guest tracking. Guest tracking must verify order reference with the associated phone/email (OTP or equivalent). Customer-facing portal is tracking-focused: orders, service requests, bookings and project progress. Do not build a broad CRM/profile dashboard.

## Administration
- Group Administrator: all five businesses, business admins/staff permissions, group-wide transactions/reports, shared settings and audit monitoring.
- Individual Business Administrator: only authorised business data; own products, services, categories, content, orders, enquiries, customers and transactions.
- Enforce tenant scoping server-side. Include role-based permissions and audit logs.

## Live support
Two-way live chat, routed to the originating business, with assignment, transfers, order context, attachments, history and escalation. WhatsApp remains a separate support channel.

## Payments and notifications
Evaluate Paystack and Flutterwave. Server-side payment verification is mandatory. Support payment references, receipts, failed-payment/refund handling and transaction dashboard. Notifications cover order confirmation, payment, dispatch/delivery and service/project updates. No paid gateway or hosting activation without explicit approval.

## Mobile and operations
Android and iOS apps share the backend. Include SEO metadata, analytics, backups, monitoring, security checks and dedicated enquiry routes. First ten business email accounts and one-year complimentary maintenance require scope and provider terms to be confirmed. Hosting, email and gateway costs remain separate budget lines.

## Data and secrets
Never commit production credentials. Use environment variables. Store payment and customer data securely, minimize personal data collection, and protect guest tracking with verification.
