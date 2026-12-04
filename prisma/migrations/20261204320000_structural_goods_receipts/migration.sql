CREATE TABLE public."ProjectGoodsReceipt" (
  "id" TEXT PRIMARY KEY,
  "purchaseOrderId" TEXT NOT NULL REFERENCES public."ProjectPurchaseOrder"("id") ON DELETE CASCADE,
  "receiptReference" TEXT,
  "deliveryNoteNumber" TEXT,
  "receivedByEmail" TEXT NOT NULL,
  "notes" TEXT,
  "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "ProjectGoodsReceipt_purchaseOrderId_receivedAt_idx"
  ON public."ProjectGoodsReceipt"("purchaseOrderId","receivedAt");

CREATE TABLE public."ProjectGoodsReceiptItem" (
  "id" TEXT PRIMARY KEY,
  "goodsReceiptId" TEXT NOT NULL REFERENCES public."ProjectGoodsReceipt"("id") ON DELETE CASCADE,
  "purchaseOrderItemId" TEXT NOT NULL REFERENCES public."ProjectPurchaseOrderItem"("id") ON DELETE RESTRICT,
  "quantityMilli" INTEGER NOT NULL CHECK ("quantityMilli" > 0),
  "condition" TEXT NOT NULL DEFAULT 'GOOD' CHECK ("condition" IN ('GOOD','DAMAGED','SHORT','REJECTED')),
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "ProjectGoodsReceiptItem_goodsReceiptId_idx"
  ON public."ProjectGoodsReceiptItem"("goodsReceiptId");
CREATE INDEX "ProjectGoodsReceiptItem_purchaseOrderItemId_createdAt_idx"
  ON public."ProjectGoodsReceiptItem"("purchaseOrderItemId","createdAt");
