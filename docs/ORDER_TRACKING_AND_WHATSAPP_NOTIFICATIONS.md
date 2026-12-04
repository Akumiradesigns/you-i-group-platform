# Customer Orders, Tracking, and Business WhatsApp Notifications

## Required customer information

Every customer order or service request captures exactly these three required customer details:
- Full name
- Phone number
- Address

Do not require customer email or a separate WhatsApp number. The supplied phone number is the contact number. The address is the delivery or service location. Existing historical records with a missing address remain readable; require it for new submissions without destructive backfills.

## Order and service tracking

Each order or service request receives a unique business-scoped reference. Customers retrieve status using the reference and phone number with verification and rate limiting. Never expose private admin notes, internal costs, or another customer's information.

Each business manages its own workflow:
- You & I Creation: received, confirmed, processing, in production/preparation, ready, dispatched, delivered, cancelled/refunded as applicable.
- You & I Management: enquiry received, booking confirmed, agreement, campaign in progress, deliverables submitted, completed.
- Sweep Feet: request received, inspection, quotation, booking confirmed, team assigned, job in progress, completed.
- You & I Autos: enquiry received, vehicle selected/reserved, payment/processing, documentation, ready for collection/delivery, delivered.
- Structural: project enquiry, inspection, quotation, agreement, project started, progress update, completed.

These are business-specific workflows, not one forced shared sequence. Admins publish customer-visible status updates; internal notes remain private.

## Automatic WhatsApp alert to the responsible business

When a new order or service request is successfully committed, enqueue an alert for its owning business. Resolve the recipient from that business's configured WhatsApp notification number; never accept the recipient from the browser or customer.

The alert includes business name, order/service reference, customer full name, phone number, address, order/service summary and item details, and submission date/time. A private admin link may be included only if access-controlled.

Recipient mapping is one-to-one: You & I Creation -> Creation number; You & I Management -> Management number; Sweep Feet -> Sweep Feet number; You & I Autos -> Autos number; Structural -> Structural number.

The Group Owner configures and verifies each business number. Do not assume the public contact number is the notification number until configured.

## Delivery architecture and safeguards

- Use the official WhatsApp Business Platform / Cloud API or an approved provider.
- Use a transactional outbox: commit the order and enqueue the notification atomically; send asynchronously with retries and idempotency.
- Store message status, provider message ID, attempts, last error, and timestamps. Keep API tokens server-side only.
- Confirm each recipient is registered and permitted to receive operational notifications; use approved templates where required.
- Handle rate limits, invalid numbers, template rejection, retryable errors, and permanent failures. Show delivery state in admin and allow permitted retries.
- Keep customer-facing order confirmation/tracking separate from business WhatsApp alerts.
- Never activate a paid provider or incur messaging charges without explicit owner approval. Until configured, show pending/not-configured rather than silently discarding alerts.

## Configuration and rollout

1. Group Owner configures the five business WhatsApp notification numbers.
2. Owner approves the provider and any charges.
3. Provider credentials and approved templates are configured securely server-side.
4. Verify each recipient and test one controlled notification per business.
5. Enable live notifications only after successful tests.
6. Monitor delivery and retry failures in admin.

The existing Business.whatsappNumber field is a starting point for per-business recipient mapping, not proof that a number is verified or connected to WhatsApp Business Platform.

## Acceptance criteria

- New submissions require only full name, phone number, and address as customer details.
- The responsible business receives its own alert, not another business's alert.
- Alerts contain all three customer details and the order/service summary.
- Notification enqueue is atomic with order/request creation; provider downtime cannot lose the event.
- Retries do not send duplicate messages.
- Provider credentials are never exposed in frontend code or repository files.
- Customer tracking uses reference plus phone verification and reveals only customer-visible information.
- No paid integration is activated without owner approval.

## Development implementation status (2026-12-04)

Committed on the isolated `unified-admin-enhancement` branch:
- ServiceRequest now has a required customerAddress field in Prisma; the additive migration preserves existing rows with an empty legacy address and does not backfill invented values.
- Public service enquiry form now requests full name, phone number, address, service and optional service details; it no longer requests customer email.
- Service request creation and a BusinessNotification outbox record are committed in one database transaction. The outbox captures the responsible business, configured recipient number (if any), and customer/order details.
- Customer tracking now returns only customer-visible ProjectUpdate entries for service requests and displays them in the customer portal.

Not yet implemented or verified:
- A WhatsApp provider adapter/worker, approved templates, number verification, delivery receipts, retry processing, and Group Owner settings UI.
- Transactional order creation/checkout and order-created WhatsApp alerts. The existing cart explicitly remains disabled pending secure order/payment services.
- Equivalent structured customer address capture for the product/vehicle checkout path.
- Rate limiting or OTP verification for the public tracking endpoint.
- Build/typecheck, automated tests, migration execution, and live deployment.

The outbox is a durable queued record only; it does not send a WhatsApp message by itself. Do not enable live sending until provider setup and owner approval are complete.


### No-cost Group Owner recipient settings (development only)

Committed to the isolated development branch:
- Added a Group Owner-only settings page at `/dashboard/notifications`, linked from the group overview.
- The Group Owner can save a separate notification recipient number for each active business using the existing `Business.whatsappNumber` field.
- Nigerian local mobile numbers beginning with 0 are normalized to +234; international numbers in E.164-style format are accepted.
- Updates are recorded in the existing AuditLog with the signed-in Group Owner email in metadata.
- Both the page and API enforce Group Owner access server-side. Business users cannot view or change the group-wide recipient list.
- The page explicitly displays **Not connected**. Saving a number does not connect WhatsApp, send messages, or activate a paid service.

Still outstanding:
- No WhatsApp provider, credentials, worker, approved template, delivery/retry processing, or message sending is configured.
- The current service-request outbox remains queued; this settings work does not dispatch it.
- Product/vehicle checkout and order-created notification enqueue remain unimplemented.
- Tracking rate limiting/OTP remains outstanding.
- Build/typecheck, automated tests, migration execution, and live deployment have not been performed.


### Read-only notification queue monitoring

Also committed on the development branch:
- Added a read-only notification queue page at `/dashboard/notifications/outbox`.
- Group Owner can view queued records across the group; a business login can view only its assigned business queue.
- Queue records show business, event type, configured recipient, current status, attempt count, timestamp, and last recorded error. Customer payload details are not exposed in this monitoring view.
- The page clearly states that WhatsApp is disconnected and no send/retry action is available. It does not make external calls or incur messaging costs.


### No-cost customer-confirmed WhatsApp handoff

Implemented on the isolated development branch:
- After a customer successfully submits a service enquiry, the response includes the configured WhatsApp recipient for that business.
- The customer sees a **Send enquiry to [business] on WhatsApp** link.
- The link opens the official WhatsApp Click to Chat destination with a pre-filled message containing the service-request reference, customer name, phone, address, service, and optional details.
- The customer must review and tap **Send** inside WhatsApp. This is not silent or automatic sending, and no WhatsApp API/provider or paid integration is used.
- If a business has no recipient number configured, the enquiry still saves and the WhatsApp handoff link is not shown.
- This covers the current service-enquiry form. Product/vehicle cart checkout is still disabled and has not been connected to order creation or WhatsApp handoff.
- The existing database notification outbox remains a queued record for future provider integration; it is not dispatched by this click-to-chat path.


### Product order checkout and free WhatsApp handoff

Committed to the isolated development branch:
- Replaced the disabled cart checkout control with a customer order-request form requiring only full name, phone number and delivery address.
- Added `POST /api/orders`. It ignores client-supplied prices and business names, resolves each active business by slug, reloads product/variant prices and availability from the database, validates quantities, and creates one order per business.
- When the cart contains products from more than one business, all business orders and their notification outbox records are created inside one database transaction. If any business order fails validation, the transaction is rolled back.
- Order lines preserve the product/variant name, SKU, quantity and server-calculated price. The order total is calculated in kobo on the server. Delivery charges remain zero until the relevant business confirms them.
- Each order is created as `PENDING_PAYMENT`. The website does not collect payment, mark an order as paid, or activate a payment provider.
- A matching `ORDER_CREATED` notification record is written to the responsible business's outbox in the same transaction.
- After successful submission, the customer receives a separate reference for each business and a free WhatsApp Click to Chat link for each configured recipient. The customer must tap Send in WhatsApp.
- Replaced the Sweep Feet-only admin orders page with a shared, access-scoped order manager. Group Owner can see all businesses; a business login sees only its own orders. Business administrators can update order status, with audit records.
- Vehicle cart items are not accepted by this product checkout; You & I Autos vehicle purchases continue through the Autos enquiry process until a dedicated vehicle reservation workflow is built.

Important limitations before production:
- Product stock is checked at order submission but is not reserved or deducted yet. Concurrent orders can therefore exceed stock before the business confirms them. Do not treat this as final stock-control integration.
- Payment confirmation, stock deduction through the inventory movement ledger, cancellation/restock reconciliation, delivery pricing, order expiry, duplicate-submission idempotency and abuse/rate limiting remain to be implemented.
- The order tracking endpoint still needs durable rate limiting or OTP protection.
- Build/typecheck, automated tests, database migration execution and live deployment have not been performed.


### Reserved payment gateway integration point (not connected)

The customer checkout now includes a dedicated **Payment** section marked **Coming later**. It is a visual placeholder only:
- No payment provider, SDK, API key, webhook, redirect, charge, or payment collection is active.
- Order submission continues to create a `PENDING_PAYMENT` order request. The business confirms payment separately.
- The reserved integration must be provider-neutral and must not mark an order as paid based on a browser redirect or customer-submitted claim.
- When the gateway is selected later, implement server-created payment intents/transactions, verified provider webhooks, signature verification, idempotent event handling, amount/currency/order-reference matching, payment status history, refunds/reversals, and reconciliation.
- A successful payment must be linked to the exact order and business that created it. For multi-business carts, each business order must have its own correctly allocated payment record or a rigorously reconciled split-payment flow.
- Gateway selection, credentials, fees, production activation and live transactions require the user's explicit approval at that later stage.

Do not treat the placeholder as a functioning payment method.


### Customer tracking abuse protection

The public tracking endpoint now applies a database-backed attempt limit using a one-way hash of the request IP address:
- Five lookup attempts are allowed in a rolling 15-minute window per IP.
- Further attempts receive HTTP 429 with a 15-minute retry hint.
- The stored key is a SHA-256 hash; raw IP addresses are not written to this rate-limit table.
- The migration `20261204220000_customer_tracking_rate_limit` must be applied before this endpoint change can run successfully.
- This is an abuse-throttling layer, not identity verification. Phone-number matching remains the current customer check; stronger OTP verification can be added if a no-cost, reliable delivery method is selected.
- Expired hashed-IP rows currently require periodic cleanup as an operational maintenance task.


### Order progress history and customer updates

The order-management workspace now supports progress notes alongside order status changes:
- Each update is stored in `OrderStatusUpdate` with the order reference, status, timestamp, optional note, and a customer-visibility flag.
- Business administrators can publish a note to the customer tracking page or keep it internal by unchecking the visibility option.
- The customer tracking endpoint returns only the latest 20 updates marked `visibleToCustomer = true`; internal notes are not included in its response.
- A note can be saved without changing the current order status.
- Every status update continues to create an audit-log record.
- The additive migration `20261204230000_order_status_history` must be applied before the new status-history reads/writes can run.
- This is a tracking-page update, not an automatic WhatsApp/SMS message. No paid messaging provider is used.


## Stock reservation lifecycle

- A product order reserves each requested product/variant quantity during the same database transaction that creates the order and business notification outbox record. Multi-business checkout is all-or-nothing: if any product or variant cannot be reserved, no order is committed.
- Reservation checks are serialized by locking the parent product and selected variant rows. Active reservations are included in available-to-sell checks, preventing concurrent customers from reserving the same remaining stock.
- Reserved stock remains part of physical on-hand stock until the business confirms the order as PAID. That confirmation converts the reservation into a SALE movement and deducts physical stock exactly once.
- Cancelling or refund-closing an unpaid order releases its active reservations. A paid order does not automatically restock on cancellation/refund; record a RETURN only after goods are physically returned and accepted.
- Order status cannot be rolled back to PENDING_PAYMENT after it has advanced. Active reservations do not automatically expire; the business must confirm payment or cancel the unpaid order.
