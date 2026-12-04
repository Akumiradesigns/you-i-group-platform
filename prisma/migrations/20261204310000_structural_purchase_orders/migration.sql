CREATE TABLE public."ProjectPurchaseOrder" (
  "id" TEXT PRIMARY KEY,
  "serviceRequestId" TEXT NOT NULL REFERENCES public."ServiceRequest"("id") ON DELETE CASCADE,
  "purchaseOrderNumber" TEXT NOT NULL UNIQUE,
  "supplierName" TEXT NOT NULL,
  "supplierPhone" TEXT,
  "status" TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK ("status" IN ('DRAFT','APPROVED','SENT','PARTIALLY_RECEIVED','RECEIVED','CANCELLED')),
  "totalKobo" BIGINT NOT NULL DEFAULT 0 CHECK ("totalKobo" >= 0),
  "notes" TEXT,
  "orderedAt" TIMESTAMP(3),
  "expectedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "ProjectPurchaseOrder_serviceRequestId_status_createdAt_idx"
  ON public."ProjectPurchaseOrder"("serviceRequestId","status","createdAt");
CREATE INDEX "ProjectPurchaseOrder_supplierName_status_idx"
  ON public."ProjectPurchaseOrder"("supplierName","status");

CREATE TABLE public."ProjectPurchaseOrderItem" (
  "id" TEXT PRIMARY KEY,
  "purchaseOrderId" TEXT NOT NULL REFERENCES public."ProjectPurchaseOrder"("id") ON DELETE CASCADE,
  "supplierQuoteId" TEXT REFERENCES public."ProjectSupplierQuote"("id") ON DELETE SET NULL,
  "description" TEXT NOT NULL,
  "unit" TEXT NOT NULL,
  "quantityMilli" INTEGER NOT NULL CHECK ("quantityMilli" > 0),
  "unitRateKobo" BIGINT NOT NULL CHECK ("unitRateKobo" >= 0),
  "lineTotalKobo" BIGINT NOT NULL CHECK ("lineTotalKobo" >= 0),
  "receivedQuantityMilli" INTEGER NOT NULL DEFAULT 0 CHECK ("receivedQuantityMilli" >= 0 AND "receivedQuantityMilli" <= "quantityMilli"),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "ProjectPurchaseOrderItem_purchaseOrderId_createdAt_idx"
  ON public."ProjectPurchaseOrderItem"("purchaseOrderId","createdAt");
CREATE INDEX "ProjectPurchaseOrderItem_supplierQuoteId_idx"
  ON public."ProjectPurchaseOrderItem"("supplierQuoteId");
