CREATE TYPE "InventoryMovementType" AS ENUM (
  'OPENING_BALANCE',
  'RESTOCK',
  'SALE',
  'ADJUSTMENT_INCREASE',
  'ADJUSTMENT_DECREASE',
  'DAMAGE',
  'RETURN',
  'MISSING',
  'JOB_USAGE',
  'TRANSFER_IN',
  'TRANSFER_OUT'
);

CREATE TABLE "InventoryMovement" (
  "id" TEXT NOT NULL,
  "businessId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "productVariantId" TEXT,
  "movementType" "InventoryMovementType" NOT NULL,
  "quantityDelta" INTEGER NOT NULL,
  "reference" TEXT,
  "notes" TEXT,
  "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "InventoryMovement_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "InventoryMovement_quantityDelta_check" CHECK ("quantityDelta" <> 0)
);

CREATE INDEX "InventoryMovement_businessId_occurredAt_idx" ON "InventoryMovement"("businessId", "occurredAt");
CREATE INDEX "InventoryMovement_productId_occurredAt_idx" ON "InventoryMovement"("productId", "occurredAt");
CREATE INDEX "InventoryMovement_productVariantId_occurredAt_idx" ON "InventoryMovement"("productVariantId", "occurredAt");
CREATE INDEX "InventoryMovement_businessId_movementType_occurredAt_idx" ON "InventoryMovement"("businessId", "movementType", "occurredAt");

ALTER TABLE "InventoryMovement" ADD CONSTRAINT "InventoryMovement_businessId_fkey"
  FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "InventoryMovement" ADD CONSTRAINT "InventoryMovement_productId_fkey"
  FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "InventoryMovement" ADD CONSTRAINT "InventoryMovement_productVariantId_fkey"
  FOREIGN KEY ("productVariantId") REFERENCES "ProductVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
