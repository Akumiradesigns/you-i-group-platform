ALTER TABLE public."ProjectPurchaseOrderItem"
  ADD COLUMN "acceptedQuantityMilli" INTEGER NOT NULL DEFAULT 0
  CHECK ("acceptedQuantityMilli" >= 0 AND "acceptedQuantityMilli" <= "receivedQuantityMilli");

ALTER TABLE public."ProjectGoodsReceiptItem"
  ADD COLUMN "acceptedQuantityMilli" INTEGER NOT NULL DEFAULT 0
  CHECK ("acceptedQuantityMilli" >= 0 AND "acceptedQuantityMilli" <= "quantityMilli");
