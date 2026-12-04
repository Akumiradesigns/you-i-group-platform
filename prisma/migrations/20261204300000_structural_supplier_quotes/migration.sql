CREATE TABLE public."ProjectSupplierQuote" (
  "id" TEXT PRIMARY KEY,
  "serviceRequestId" TEXT NOT NULL REFERENCES public."ServiceRequest"("id") ON DELETE CASCADE,
  "billItemId" TEXT REFERENCES public."ProjectBillOfQuantityItem"("id") ON DELETE SET NULL,
  "supplierName" TEXT NOT NULL,
  "supplierPhone" TEXT,
  "quoteReference" TEXT,
  "description" TEXT NOT NULL,
  "unit" TEXT NOT NULL,
  "quantityMilli" INTEGER NOT NULL CHECK ("quantityMilli" > 0),
  "unitRateKobo" BIGINT NOT NULL CHECK ("unitRateKobo" >= 0),
  "totalKobo" BIGINT NOT NULL CHECK ("totalKobo" >= 0),
  "status" TEXT NOT NULL DEFAULT 'RECEIVED'
    CHECK ("status" IN ('RECEIVED','UNDER_REVIEW','SELECTED','NOT_SELECTED','EXPIRED')),
  "quotedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "validUntil" TIMESTAMP(3),
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "ProjectSupplierQuote_serviceRequestId_status_quotedAt_idx"
  ON public."ProjectSupplierQuote"("serviceRequestId","status","quotedAt");
CREATE INDEX "ProjectSupplierQuote_billItemId_status_idx"
  ON public."ProjectSupplierQuote"("billItemId","status");
CREATE INDEX "ProjectSupplierQuote_serviceRequestId_supplierName_idx"
  ON public."ProjectSupplierQuote"("serviceRequestId","supplierName");
