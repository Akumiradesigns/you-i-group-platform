ALTER TABLE public."Order"
  ADD COLUMN IF NOT EXISTS "paymentExpiresAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "paymentReportedAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "Order_paymentExpiresAt_idx"
  ON public."Order" ("paymentExpiresAt");

CREATE INDEX IF NOT EXISTS "Order_paymentReportedAt_idx"
  ON public."Order" ("paymentReportedAt");
