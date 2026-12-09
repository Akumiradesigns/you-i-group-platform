ALTER TABLE public."Order"
  ADD COLUMN "paymentExpiresAt" TIMESTAMP(3),
  ADD COLUMN "paymentReportedAt" TIMESTAMP(3);

CREATE INDEX "Order_paymentExpiresAt_idx"
  ON public."Order" ("paymentExpiresAt");

CREATE INDEX "Order_paymentReportedAt_idx"
  ON public."Order" ("paymentReportedAt");
