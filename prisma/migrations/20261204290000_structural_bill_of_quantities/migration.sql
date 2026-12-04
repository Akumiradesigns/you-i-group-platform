CREATE TABLE public."ProjectBillOfQuantities" (
  "id" TEXT PRIMARY KEY,
  "serviceRequestId" TEXT NOT NULL REFERENCES public."ServiceRequest"("id") ON DELETE CASCADE,
  "revision" INTEGER NOT NULL DEFAULT 1 CHECK ("revision" > 0),
  "status" TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK ("status" IN ('DRAFT','SUBMITTED','APPROVED','REJECTED')),
  "notes" TEXT,
  "totalKobo" BIGINT NOT NULL DEFAULT 0 CHECK ("totalKobo" >= 0),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("serviceRequestId","revision")
);
CREATE INDEX "ProjectBillOfQuantities_serviceRequestId_status_idx"
  ON public."ProjectBillOfQuantities"("serviceRequestId","status");

CREATE TABLE public."ProjectBillOfQuantityItem" (
  "id" TEXT PRIMARY KEY,
  "billOfQuantitiesId" TEXT NOT NULL REFERENCES public."ProjectBillOfQuantities"("id") ON DELETE CASCADE,
  "itemCode" TEXT,
  "description" TEXT NOT NULL,
  "unit" TEXT NOT NULL,
  "quantityMilli" INTEGER NOT NULL CHECK ("quantityMilli" > 0),
  "unitRateKobo" BIGINT NOT NULL CHECK ("unitRateKobo" >= 0),
  "lineTotalKobo" BIGINT NOT NULL CHECK ("lineTotalKobo" >= 0),
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "ProjectBillOfQuantityItem_billOfQuantitiesId_sortOrder_createdAt_idx"
  ON public."ProjectBillOfQuantityItem"("billOfQuantitiesId","sortOrder","createdAt");
