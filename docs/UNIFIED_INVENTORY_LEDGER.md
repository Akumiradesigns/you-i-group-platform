# Unified Inventory & Stock Movement Ledger

## Purpose

The shared admin portal now has a business-scoped inventory ledger for product stock. It records why stock changes and updates the current product or variant quantity in the same database statement.

## Supported movement types

- Opening balance
- Restock / stock received
- Sale
- Stock correction increase or decrease
- Damaged stock
- Customer return
- Missing / lost stock
- Used on a job
- Transfer in / transfer out

Increase and decrease directions are determined by the movement type. Users enter a positive whole-number quantity. The server stores a signed quantity delta and rejects a decrease that would take stock below zero.

## Scope and controls

- The inventory API resolves the signed-in account's permitted business from its server-side membership. It does not trust a browser-supplied business ID.
- The API is available to the Creation and Sweep Feet workspaces that currently use the shared Product / ProductVariant tables.
- Product-level and variant-level stock are handled separately. For variant movements, the parent Product stock total is adjusted by the same delta to keep the existing aggregate total aligned.
- Staff accounts can view stock history but cannot record movements. Business administrators and the Group Owner can record movements.
- The ledger stores product and optional variant references, movement type, signed quantity, reference, notes, occurrence time and creation time.
- The user can continue to adjust quantities at any time by recording a correction or restock; there is no hardcoded quantity cap.

## Existing data and limitations

- The migration is additive and has not been applied to any database.
- Existing stock quantities have not been backfilled as opening balances. This avoids inventing historical dates or movements. An authorised administrator can record an opening balance when ready to establish the ledger baseline.
- New customer product orders now create one active stock reservation per order line inside the same database transaction as the order and WhatsApp outbox row. Reservation uses row locks on the parent product (and selected variant) and checks both product aggregate availability and variant availability, so simultaneous checkouts cannot reserve the same remaining units. If any line cannot be reserved, the entire multi-business checkout transaction rolls back.
- Active reservations reduce available-to-sell stock but do not reduce physical on-hand stock. When an order is confirmed PAID, the reservation is atomically converted into a SALE: physical product and variant stock is deducted, the reservation is marked CONSUMED, and the movement/status/audit records are committed together. This avoids double deduction.
- Cancelling or refund-pending/refunded orders while still unpaid releases active reservations. Paid orders do not automatically restore stock on cancellation/refund; record a RETURN only after goods are physically received and accepted. Orders cannot be moved backwards to PENDING_PAYMENT.
- Inventory adjustments and the older Creation/Sweep Feet stock editors now check active reservations before reducing quantities, so administrators cannot reduce on-hand stock below quantities already promised to customers.
- Reservations do not expire automatically in this phase. They remain held until the business confirms payment or cancels/refund-closes the unpaid order.
- Product order checkout stores the selected variant on each order line. Stock is deducted only when an administrator changes an order from PENDING_PAYMENT to PAID. The order status update, product/variant stock changes, SALE movement rows, customer status history and audit log run in one database transaction. Insufficient stock rejects the confirmation without partially deducting stock. Repeated status updates do not deduct stock twice.
- Orders cannot move directly from PENDING_PAYMENT to processing, dispatch or delivery; they must first be confirmed as PAID. Cancelled and refunded orders cannot be reopened through the status update. Refunds/cancellations do not automatically put stock back: an administrator must record a RETURN only when the goods are physically received back and accepted.
- Cleaning, renovation and construction job materials cannot be inferred from a service request description. An administrator records each actual material use as JOB_USAGE and enters the service request reference. The API verifies that the reference belongs to the same business and stores a structured link to that request. This is a deliberate, explicit usage entry rather than an assumed automatic deduction.
- The existing You & I Creation stock editor and Sweep Feet product editor now record stock changes in this ledger. New Creation product options and newly added Sweep Feet variants also record opening stock. Older stock changes made before these updates are not backfilled, and direct database edits outside the application are not captured.
- Stock transfers between two businesses require a paired transfer workflow and are not yet implemented as one atomic cross-business operation.
- The history page currently displays the latest 250 records per business.
- No production migration, stock backfill, deployment, or live data mutation has been performed.

## Verification required before production

1. Generate the Prisma client and run schema validation.
2. Apply the migration to an isolated database first.
3. Test product and variant increases/decreases, including concurrent updates and insufficient-stock rejection.
4. Confirm tenant isolation, staff read-only behavior and Group Owner access.
5. Connect checkout, returns, cleaning-job usage and the remaining legacy stock editors to this ledger.
6. Reconcile current product/variant totals before enabling the new movement workflow for live stock.
