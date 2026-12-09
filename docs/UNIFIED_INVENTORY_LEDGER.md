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
- Cart availability is refreshed from current product and variant stock when the cart is opened, revisited or remains active. Order submission validates stock again, but does not reserve or deduct it while awaiting payment. A pending unpaid order therefore does not reduce stock available to other customers.
- When the business confirms actual payment, the database rechecks current product and variant stock and atomically deducts the order quantity. It writes one SALE movement per product line together with the PAID status and audit history. If stock is insufficient, the entire confirmation fails and no successful payment record is created.
- Unpaid cancellations do not release stock because new orders do not hold stock. Paid orders do not automatically restore stock on cancellation/refund; record a RETURN only after goods are physically received and accepted. Orders cannot be moved backwards to PENDING_PAYMENT.
- Older reservation records are historical data and are not automatically deleted or released by this workflow. They must not be treated as stock held for new unpaid orders.
- The bank-transfer countdown is separate from inventory. It does not reserve stock and does not change physical stock when it expires.
- Product order checkout stores the selected variant on each order line. Stock is deducted only when an administrator confirms actual payment. The order status update, product/variant stock changes, SALE movement rows, customer status history and audit log run in one database transaction. Insufficient stock rejects the confirmation without partially deducting stock. Repeated status updates do not deduct stock twice.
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
