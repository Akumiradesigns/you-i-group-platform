CREATE TABLE "OrderStatusUpdate" (
  "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "status" "OrderStatus" NOT NULL,
  "note" TEXT,
  "visibleToCustomer" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OrderStatusUpdate_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "OrderStatusUpdate_orderId_createdAt_idx"
  ON "OrderStatusUpdate"("orderId", "createdAt");
CREATE INDEX "OrderStatusUpdate_visibleToCustomer_createdAt_idx"
  ON "OrderStatusUpdate"("visibleToCustomer", "createdAt");

ALTER TABLE "OrderStatusUpdate" ADD CONSTRAINT "OrderStatusUpdate_orderId_fkey"
  FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
