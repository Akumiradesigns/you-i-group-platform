-- Additive finance ledger foundation. This migration does not rewrite or delete legacy records.
CREATE TABLE IF NOT EXISTS public."FinanceEntry" (
  "id" TEXT PRIMARY KEY,
  "businessId" TEXT NOT NULL REFERENCES public."Business"("id") ON DELETE CASCADE,
  "createdByUserId" TEXT REFERENCES public."User"("id") ON DELETE SET NULL,
  "entryType" TEXT NOT NULL CHECK ("entryType" IN (
    'REVENUE_RECOGNIZED',
    'CASH_RECEIPT',
    'CREDIT_ISSUED',
    'CREDIT_REPAYMENT',
    'DIRECT_COST',
    'EXPENSE',
    'SUPPLIER_PAYMENT',
    'TALENT_PAYOUT'
  )),
  "amountKobo" BIGINT NOT NULL CHECK ("amountKobo" > 0),
  "currency" TEXT NOT NULL DEFAULT 'NGN',
  "description" TEXT NOT NULL,
  "customerName" TEXT,
  "customerPhone" TEXT,
  "supplierName" TEXT,
  "reference" TEXT,
  "paymentMethod" TEXT,
  "status" TEXT NOT NULL DEFAULT 'RECORDED',
  "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "dueAt" TIMESTAMP(3),
  "relatedEntityType" TEXT,
  "relatedEntityId" TEXT,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "FinanceEntry_businessId_entryType_occurredAt_idx"
  ON public."FinanceEntry"("businessId", "entryType", "occurredAt");
CREATE INDEX IF NOT EXISTS "FinanceEntry_businessId_status_dueAt_idx"
  ON public."FinanceEntry"("businessId", "status", "dueAt");
CREATE INDEX IF NOT EXISTS "FinanceEntry_businessId_customerPhone_occurredAt_idx"
  ON public."FinanceEntry"("businessId", "customerPhone", "occurredAt");
CREATE INDEX IF NOT EXISTS "FinanceEntry_businessId_relatedEntityType_relatedEntityId_idx"
  ON public."FinanceEntry"("businessId", "relatedEntityType", "relatedEntityId");
