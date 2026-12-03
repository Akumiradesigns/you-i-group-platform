# Platform data model and security rules

This document describes the first database foundation. It is not a claim that customer-facing workflows or production security are already live.

## Tenant boundaries
- Every catalogue, order, service request and support conversation belongs to one business.
- Business administrators and staff must be scoped to their assigned business on the server.
- Group administrators may access all five businesses.
- Never rely on a business ID supplied by the browser as proof of permission. Resolve and verify the user's membership server-side on every protected operation.
- All business-specific list, detail, update and delete queries must include the authorised business scope.

## Guest and registered customers
- Customer accounts are optional.
- Orders and service requests can exist without a registered customer record.
- Keep the supplied customer name, phone and optional email on the order/request so guest records remain usable.
- Guest tracking must require a valid reference plus verification of the associated phone or email. Do not expose records from reference-only lookups.
- OTP delivery and rate limiting must be implemented before guest tracking is exposed publicly.

## Product orders
- Prices and stock must be re-read and validated on the server during checkout.
- Store order-item name, SKU and unit-price snapshots so historical receipts do not change when catalogue data changes.
- Decrement/reserve stock transactionally; do not trust cart totals from the browser.
- Product purchases stay inside the platform. WhatsApp is a support channel, not the checkout destination.
- Store monetary values as integer kobo, never floating-point naira.

## Service requests and projects
- Service requests begin as enquiries and move through inspection, assessment, quotation, approval and delivery stages.
- Do not issue or display a quotation until the business records the required inspection/assessment.
- Inspection scheduling is initiated through the relevant business WhatsApp channel. Business contact numbers must be configured and verified before enabling those links.
- Project updates marked customer-visible may be shown in the tracking experience; internal notes must remain private.

## Payments
- A payment is not successful because a browser returns to a success page.
- Verify payment server-to-server with the payment provider and validate provider reference, amount, currency and intended order/request before marking it successful.
- Webhook handlers must be signature-verified and idempotent.
- Refunds and failed payments must retain their transaction history.
- A payment record must be linked to the relevant order or service request by application-level validation.

## Support chat
- Every conversation is assigned to exactly one business context.
- Staff access, assignment and transfer must be checked against business membership.
- Keep customer messages and staff messages distinguishable; restrict attachments by type and size and store them outside the public application bundle.

## Operational safeguards still required
- Authentication, password reset and session security.
- OTP provider and abuse/rate-limit controls.
- Payment gateway integration and verified webhooks.
- Database migrations, backups, monitoring and recovery testing.
- Privacy notice, retention policy and access/deletion procedures.
- Automated tests for tenant isolation, guest tracking, checkout totals and payment verification.

No production credentials, payment keys, customer records or unverified WhatsApp numbers belong in source control.
