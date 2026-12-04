# Unified Finance Ledger

## Scope

The private administration portal now has a shared finance ledger foundation used by all business workspaces. Records are isolated by the business resolved from the authenticated user's database membership. The browser supplies a business slug only as a selection; the API verifies that slug against server-resolved access and uses the database business ID for every query.

## Entry types

- `REVENUE_RECOGNIZED`: earned revenue, whether or not payment has arrived.
- `CASH_RECEIPT`: money actually received.
- `CREDIT_ISSUED`: an amount sold or supplied on credit; not cash received.
- `CREDIT_REPAYMENT`: cash received against a previously issued credit.
- `DIRECT_COST`: direct cost attributable to a sale, job or project.
- `EXPENSE`: operating expense.
- `SUPPLIER_PAYMENT`: cash paid to a supplier.
- `TALENT_PAYOUT`: payment made to represented talent.

Amounts are stored as integer kobo. The current ledger accepts NGN only so monthly totals cannot accidentally combine unlike currencies.

## Current interface

- Group and business administrators can add records.
- Staff can view their assigned business ledger but cannot create finance records.
- Each workspace links to its own ledger.
- Monthly summaries keep earned revenue, actual cash receipts, credit issued and outflows in separate columns.
- Recent records show the recorded transaction details.

## Accounting safeguards and known limitations

- Do not treat `CREDIT_ISSUED` as cash received.
- `CREDIT_REPAYMENT` is cash received; it is not new revenue.
- Do not calculate net profit by subtracting all supplier payments and all direct costs until the accounting workflow prevents the same cost being recorded twice.
- Customer-level outstanding balances are not yet authoritative: credit repayments need allocation to specific credit invoices before balances can be reconciled.
- Existing Sweep Feet finance records remain in the legacy `SweepFeetFinanceEntry` table. They have not been silently migrated or deleted. A reviewed, duplicate-safe reconciliation is required before combining historical records.
- Existing Management payment records remain in their Management-specific tables. They have not been automatically copied into the shared ledger.
- Edit/reversal controls, approval workflow, export, receipt attachment and complete audit-event coverage remain to be implemented.
- The schema migration is committed to the development branch only. It has not been applied to any live database.

## Release gate

Before enabling this ledger in production, generate/validate the Prisma client, apply the additive migration to an isolated database, test all role and tenant boundaries, reconcile legacy records, and verify monthly totals against source transactions. No production migration or data conversion is authorised by this implementation.


## Audit and error handling enhancement

- New finance entries and their `AuditLog` event are now written in one PostgreSQL statement using a data-modifying CTE. If the audit event cannot be written, the finance entry is not committed independently.
- The audit metadata records the entry category, amount in kobo, description, and authenticated login email. The shared business login model means this identifies the login used, not a specific staff member.
- User-input validation failures return a client error. Unexpected database or server failures are logged server-side and return a generic server error rather than being misreported as invalid input.
- Existing entries are not retroactively given audit events. No finance records were changed or migrated by this code update.
