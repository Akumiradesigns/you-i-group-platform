ALTER TABLE "InventoryMovement" ADD COLUMN "serviceRequestId" TEXT;

CREATE INDEX "InventoryMovement_serviceRequestId_occurredAt_idx"
  ON "InventoryMovement"("serviceRequestId","occurredAt");

ALTER TABLE "InventoryMovement" ADD CONSTRAINT "InventoryMovement_serviceRequestId_fkey"
  FOREIGN KEY ("serviceRequestId") REFERENCES "ServiceRequest"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
