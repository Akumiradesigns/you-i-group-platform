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
