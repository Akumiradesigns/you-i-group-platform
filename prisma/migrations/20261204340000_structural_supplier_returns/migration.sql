CREATE TABLE public."ProjectSupplierReturn" (
  "id" TEXT PRIMARY KEY,
  "purchaseOrderId" TEXT NOT NULL REFERENCES public."ProjectPurchaseOrder"("id") ON DELETE CASCADE,
  "returnReference" TEXT NOT NULL UNIQUE,
  "supplierName" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK ("status" IN ('DRAFT','SENT','ACKNOWLEDGED','REPLACEMENT_PENDING','CREDIT_PENDING','CLOSED','CANCELLED')),
  "reason" TEXT NOT NULL,
  "resolution" TEXT,
  "notes" TEXT,
  "createdByEmail" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "ProjectSupplierReturn_purchaseOrderId_status_createdAt_idx"
  ON public."ProjectSupplierReturn"("purchaseOrderId","status","createdAt");

CREATE TABLE public."ProjectSupplierReturnItem" (
  "id" TEXT PRIMARY KEY,
  "supplierReturnId" TEXT NOT NULL REFERENCES public."ProjectSupplierReturn"("id") ON DELETE CASCADE,
  "purchaseOrderItemId" TEXT NOT NULL REFERENCES public."ProjectPurchaseOrderItem"("id") ON DELETE RESTRICT,
  "quantityMilli" INTEGER NOT NULL CHECK ("quantityMilli" > 0),
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "ProjectSupplierReturnItem_supplierReturnId_idx"
  ON public."ProjectSupplierReturnItem"("supplierReturnId");
CREATE INDEX "ProjectSupplierReturnItem_purchaseOrderItemId_createdAt_idx"
  ON public."ProjectSupplierReturnItem"("purchaseOrderItemId","createdAt");
