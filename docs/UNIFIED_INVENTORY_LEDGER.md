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
- The first implementation records movements entered through the new Inventory & Stock Control page. Automatic sale/checkout deductions, returns linked to an order, and job-usage integration still need to be connected to their respective workflows before the ledger can be treated as a complete stock audit.
- Existing legacy product editors and endpoints may still update stock directly until those workflows are migrated to use the ledger. Do not treat the movement history as a complete history of all historical or legacy stock edits yet.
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
