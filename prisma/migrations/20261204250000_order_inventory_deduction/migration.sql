ALTER TABLE "OrderItem" ADD COLUMN "productVariantId" TEXT;

ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_productVariantId_fkey"
  FOREIGN KEY ("productVariantId") REFERENCES "ProductVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "OrderItem_productVariantId_idx" ON "OrderItem"("productVariantId");

CREATE OR REPLACE FUNCTION public.update_order_status_with_inventory(
  p_business_id TEXT,
  p_reference TEXT,
  p_status "OrderStatus",
  p_note TEXT,
  p_visible_to_customer BOOLEAN,
  p_updated_by TEXT
)
RETURNS TABLE("reference" TEXT, "status" TEXT, "stock_deducted" BOOLEAN)
LANGUAGE plpgsql
AS $$
DECLARE
  v_order RECORD;
  v_item RECORD;
  v_deducted BOOLEAN := FALSE;
BEGIN
  SELECT o."id", o."businessId", o."reference", o."status"
    INTO v_order
  FROM public."Order" o
  WHERE o."businessId" = p_business_id AND o."reference" = p_reference
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF v_order."status" IN ('CANCELLED','REFUNDED') AND p_status <> v_order."status" THEN
    RAISE EXCEPTION 'ORDER_CLOSED';
  END IF;

  IF v_order."status" = 'PENDING_PAYMENT' AND p_status = 'PAID' THEN
    FOR v_item IN
      SELECT oi."productId", oi."productVariantId", oi."quantity", oi."productName"
      FROM public."OrderItem" oi
      WHERE oi."orderId" = v_order."id" AND oi."productId" IS NOT NULL
      ORDER BY oi."productId", oi."productVariantId"
    LOOP
      IF v_item."productVariantId" IS NOT NULL THEN
        UPDATE public."ProductVariant" pv
        SET "stock" = pv."stock" - v_item."quantity", "updatedAt" = NOW()
        FROM public."Product" p
        WHERE pv."id" = v_item."productVariantId"
          AND pv."productId" = v_item."productId"
          AND p."id" = pv."productId"
          AND p."businessId" = p_business_id
          AND pv."stock" >= v_item."quantity";
        IF NOT FOUND THEN
          RAISE EXCEPTION 'INSUFFICIENT_STOCK: %', v_item."productName";
        END IF;
      END IF;

      UPDATE public."Product" p
      SET "stock" = p."stock" - v_item."quantity", "updatedAt" = NOW()
      WHERE p."id" = v_item."productId"
        AND p."businessId" = p_business_id
        AND p."stock" >= v_item."quantity";
      IF NOT FOUND THEN
        RAISE EXCEPTION 'INSUFFICIENT_STOCK: %', v_item."productName";
      END IF;

      INSERT INTO public."InventoryMovement"
        ("id","businessId","productId","productVariantId","movementType","quantityDelta","reference","notes","occurredAt","createdAt")
      VALUES (
        gen_random_uuid()::text, p_business_id, v_item."productId", v_item."productVariantId",
        'SALE'::"InventoryMovementType", -v_item."quantity", p_reference,
        'Stock deducted when the order was confirmed as paid.', NOW(), NOW()
      );
      v_deducted := TRUE;
    END LOOP;
  ELSIF v_order."status" = 'PENDING_PAYMENT'
    AND p_status IN ('PROCESSING','DISPATCHED','DELIVERED') THEN
    RAISE EXCEPTION 'PAYMENT_CONFIRMATION_REQUIRED';
  END IF;

  UPDATE public."Order"
  SET "status" = p_status, "updatedAt" = NOW()
  WHERE "id" = v_order."id";

  INSERT INTO public."OrderStatusUpdate"
    ("id","orderId","status","note","visibleToCustomer","createdAt")
  VALUES (
    gen_random_uuid()::text, v_order."id", p_status, p_note, p_visible_to_customer, NOW()
  );

  INSERT INTO public."AuditLog"
    ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
  VALUES (
    gen_random_uuid()::text, p_business_id, NULL, 'CUSTOMER_ORDER_STATUS_UPDATED',
    'Order', v_order."id",
    jsonb_build_object('reference',p_reference,'status',p_status::text,'updatedBy',p_updated_by,'stockDeducted',v_deducted),
    NOW()
  );

  RETURN QUERY SELECT p_reference, p_status::text, v_deducted;
END;
$$;
