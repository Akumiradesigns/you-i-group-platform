# Order Stock Reservation Verification Plan

This checklist is a release gate for the stock-reservation feature. It is a test plan, not a record of tests already executed.

## Preconditions
- Apply all pending Prisma migrations in chronological order to a non-production test database first.
- Confirm the database has the current Prisma schema and PostgreSQL migration lock.
- Use test products with known on-hand stock and at least one product with multiple variants.
- Confirm no live payment gateway or WhatsApp provider is required for these tests.

## Required scenarios

1. **Single checkout:** submit an order for quantity 2 against stock 5. Expect one order, one active reservation for quantity 2, and physical stock still 5.
2. **Concurrent checkout:** with stock 5, submit two simultaneous orders each requesting quantity 3. Expect only one transaction to commit; the other must receive a stock conflict. No partial order or orphan outbox row may remain.
3. **Variant checkout:** reserve a specific variant. Expect both the variant and parent aggregate availability to account for the hold.
4. **Multi-business atomicity:** make a cart containing a reservable item in one business and an unavailable item in another. Expect the whole checkout transaction to roll back, with no orders, reservations, or outbox rows committed.
5. **Payment confirmation:** mark a reserved order PAID. Expect physical product and variant stock to decrease once, one SALE movement per order line, and reservations to become CONSUMED.
6. **Repeated PAID update:** submit the same status again. Expect no second stock deduction.
7. **Unpaid cancellation:** cancel a PENDING_PAYMENT order. Expect reservations to become RELEASED and available-to-sell stock to return.
8. **Refund-pending unpaid order:** mark an unpaid order REFUND_PENDING. Expect its reservations to be released.
9. **Paid refund:** move a paid order through refund statuses. Expect no automatic restock; a RETURN movement is required only after goods are physically received and accepted.
10. **Manual stock decrease:** attempt to reduce stock below active reservations through both the inventory ledger and legacy Creation/Sweep Feet editors. Expect a conflict and no stock or movement change.
11. **Variant deletion:** attempt to delete a variant referenced by a reservation. Expect the database to reject deletion so the reservation and order audit trail remain intact.
12. **Tenant isolation:** verify each business login can only list/update orders for its own business and the Group Owner can see permitted group orders.
13. **Tracking privacy:** verify customers can see only customer-visible progress updates and cannot access internal notes or another customer's order.

## Release checks
- Run Prisma schema validation and client generation.
- Run TypeScript checks and production builds for the root app and each affected portal.
- Execute all scenarios above against a disposable test database, including concurrency tests.
- Inspect migration SQL and query plans; verify no duplicate stock movements or orphaned reservation rows.
- Only after these checks pass should the migrations be scheduled for production deployment.
