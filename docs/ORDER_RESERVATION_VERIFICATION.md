# Order Stock and Payment Verification Plan

This checklist verifies the no-reservation policy. It is a test plan, not a record of tests already executed.

## Expected workflow

- Checkout validates current product and variant stock.
- Creating an unpaid order does not reserve stock or reduce physical stock.
- The 30-minute bank-transfer countdown is separate from inventory and does not hold stock.
- When an administrator confirms actual payment, the backend rechecks current stock and deducts it atomically with the PAID status, payment record, SALE movement, customer status history and audit log.
- If stock is insufficient at confirmation, the transaction rolls back. The order remains unpaid and no successful payment record is created.
- Repeating a PAID update must not deduct stock a second time.
- Historical reservation records are not automatically deleted or released by this change.

## Required scenarios

1. **Unpaid order:** submit an order for quantity 2 against stock 5. Expect one pending order, zero new reservations, and physical stock still 5.
2. **Multiple unpaid orders:** with stock 5, submit two unpaid orders each requesting quantity 3. Both may be created because neither holds stock; physical stock remains 5.
3. **Payment confirmation:** confirm payment for the first quantity-3 order. Expect physical stock 2, one SALE movement per product line, and the order marked PAID.
4. **Insufficient stock at confirmation:** attempt to confirm the second quantity-3 order. Expect a conflict, no Payment row with SUCCESSFUL status, no stock deduction, and the order to remain PENDING_PAYMENT.
5. **Variant confirmation:** confirm an order for a selected variant. Expect both the parent product aggregate and selected variant stock to decrease by the ordered quantity.
6. **Concurrent payment confirmations:** with stock 5, confirm two separate quantity-3 orders concurrently. Expect only one confirmation to succeed and stock never to become negative.
7. **Repeated PAID update:** submit the same status again. Expect no second stock deduction or SALE movement.
8. **Unpaid cancellation:** cancel a pending order. Expect no stock movement because no stock was reserved.
9. **Paid refund:** move a paid order through refund statuses. Expect no automatic restock; record a RETURN only after goods are physically received and accepted.
10. **Tenant isolation:** verify each business login can only list/update orders for its own business and the Group Owner can see permitted group orders.
11. **Tracking privacy:** verify customers can see only customer-visible progress updates and cannot access internal notes or another customer's order.

## Release checks

- Generate the Prisma client and run schema validation.
- Apply the migration to an isolated database first.
- Run TypeScript checks and production builds for the root app and affected business-admin portal.
- Execute the scenarios above against a disposable database, including concurrent payment-confirmation tests.
- Confirm the bank-transfer confirmation endpoint uses the inventory-aware database function and that a stock conflict creates no successful payment record.
- Do not release or delete historical reservation rows without a separate, explicit data-cleanup approval.
