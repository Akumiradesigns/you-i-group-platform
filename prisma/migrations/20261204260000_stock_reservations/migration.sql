CREATE TABLE public."InventoryReservation" (
  "id" TEXT PRIMARY KEY,
  "businessId" TEXT NOT NULL REFERENCES public."Business"("id") ON DELETE CASCADE,
  "orderId" TEXT NOT NULL REFERENCES public."Order"("id") ON DELETE CASCADE,
  "orderItemId" TEXT NOT NULL UNIQUE REFERENCES public."OrderItem"("id") ON DELETE CASCADE,
  "productId" TEXT NOT NULL REFERENCES public."Product"("id") ON DELETE RESTRICT,
  "productVariantId" TEXT REFERENCES public."ProductVariant"("id") ON DELETE RESTRICT,
  "quantity" INTEGER NOT NULL CHECK ("quantity" > 0),
  "status" TEXT NOT NULL DEFAULT 'ACTIVE' CHECK ("status" IN ('ACTIVE','CONSUMED','RELEASED')),
  "reservedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "resolvedAt" TIMESTAMP(3)
);
CREATE INDEX "InventoryReservation_businessId_status_reservedAt_idx" ON public."InventoryReservation"("businessId","status","reservedAt");
CREATE INDEX "InventoryReservation_productId_status_idx" ON public."InventoryReservation"("productId","status");
CREATE INDEX "InventoryReservation_productVariantId_status_idx" ON public."InventoryReservation"("productVariantId","status");
CREATE INDEX "InventoryReservation_orderId_status_idx" ON public."InventoryReservation"("orderId","status");

CREATE OR REPLACE FUNCTION public.reserve_order_item_stock(
  p_business_id TEXT,p_order_id TEXT,p_order_item_id TEXT,p_product_id TEXT,p_variant_id TEXT,p_quantity INTEGER
) RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE v_product_stock INTEGER; v_variant_stock INTEGER; v_reserved_product BIGINT; v_reserved_variant BIGINT;
BEGIN
  IF p_quantity IS NULL OR p_quantity <= 0 THEN RAISE EXCEPTION 'INVALID_RESERVATION_QUANTITY'; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public."Order" o
    INNER JOIN public."OrderItem" oi ON oi."orderId"=o."id"
    WHERE o."id"=p_order_id AND o."businessId"=p_business_id
      AND o."status"='PENDING_PAYMENT'::"OrderStatus"
      AND oi."id"=p_order_item_id AND oi."productId"=p_product_id
      AND oi."productVariantId" IS NOT DISTINCT FROM p_variant_id
      AND oi."quantity"=p_quantity
  ) THEN RAISE EXCEPTION 'ORDER_ITEM_RESERVATION_MISMATCH'; END IF;
  SELECT p."stock" INTO v_product_stock FROM public."Product" p
  WHERE p."id"=p_product_id AND p."businessId"=p_business_id AND p."isActive"=TRUE FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'PRODUCT_UNAVAILABLE'; END IF;
  SELECT COALESCE(SUM(r."quantity"),0) INTO v_reserved_product
  FROM public."InventoryReservation" r WHERE r."productId"=p_product_id AND r."status"='ACTIVE';
  IF v_product_stock-v_reserved_product < p_quantity THEN RAISE EXCEPTION 'INSUFFICIENT_AVAILABLE_STOCK'; END IF;
  IF p_variant_id IS NOT NULL THEN
    SELECT v."stock" INTO v_variant_stock FROM public."ProductVariant" v
    WHERE v."id"=p_variant_id AND v."productId"=p_product_id AND v."isActive"=TRUE FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'PRODUCT_OPTION_UNAVAILABLE'; END IF;
    SELECT COALESCE(SUM(r."quantity"),0) INTO v_reserved_variant
    FROM public."InventoryReservation" r WHERE r."productVariantId"=p_variant_id AND r."status"='ACTIVE';
    IF v_variant_stock-v_reserved_variant < p_quantity THEN RAISE EXCEPTION 'INSUFFICIENT_AVAILABLE_VARIANT_STOCK'; END IF;
  END IF;
  INSERT INTO public."InventoryReservation"
    ("id","businessId","orderId","orderItemId","productId","productVariantId","quantity","status","reservedAt")
  VALUES (gen_random_uuid()::text,p_business_id,p_order_id,p_order_item_id,p_product_id,p_variant_id,p_quantity,'ACTIVE',NOW());
END;
$$;

DROP FUNCTION IF EXISTS public.update_order_status_with_inventory(TEXT,TEXT,"OrderStatus",TEXT,BOOLEAN,TEXT);

CREATE FUNCTION public.update_order_status_with_inventory(
  p_business_id TEXT,p_reference TEXT,p_status "OrderStatus",p_note TEXT,p_visible_to_customer BOOLEAN,p_updated_by TEXT
) RETURNS TABLE("reference" TEXT,"status" TEXT,"stock_deducted" BOOLEAN,"reservation_released" BOOLEAN)
LANGUAGE plpgsql AS $$
DECLARE v_order RECORD; v_item RECORD; v_deducted BOOLEAN:=FALSE; v_released BOOLEAN:=FALSE; v_has_reservations BOOLEAN:=FALSE;
BEGIN
  SELECT o."id",o."businessId",o."reference",o."status" INTO v_order
  FROM public."Order" o WHERE o."businessId"=p_business_id AND o."reference"=p_reference FOR UPDATE;
  IF NOT FOUND THEN RETURN; END IF;
  IF v_order."status" IN ('CANCELLED','REFUNDED') AND p_status<>v_order."status" THEN RAISE EXCEPTION 'ORDER_CLOSED'; END IF;
  IF v_order."status"<>'PENDING_PAYMENT' AND p_status='PENDING_PAYMENT' THEN RAISE EXCEPTION 'ORDER_STATUS_ROLLBACK_NOT_ALLOWED'; END IF;
  IF v_order."status"='PENDING_PAYMENT' AND p_status IN ('PROCESSING','DISPATCHED','DELIVERED') THEN RAISE EXCEPTION 'PAYMENT_CONFIRMATION_REQUIRED'; END IF;

  IF v_order."status"='PENDING_PAYMENT' AND p_status='PAID' THEN
    SELECT EXISTS(SELECT 1 FROM public."InventoryReservation" r WHERE r."orderId"=v_order."id" AND r."status"='ACTIVE') INTO v_has_reservations;
    IF v_has_reservations THEN
      FOR v_item IN
        SELECT r."id" AS "reservationId",r."productId",r."productVariantId",r."quantity",oi."productName"
        FROM public."InventoryReservation" r INNER JOIN public."OrderItem" oi ON oi."id"=r."orderItemId"
        WHERE r."orderId"=v_order."id" AND r."status"='ACTIVE'
        ORDER BY r."productId",r."productVariantId" FOR UPDATE OF r
      LOOP
        UPDATE public."Product" p SET "stock"=p."stock"-v_item."quantity","updatedAt"=NOW()
        WHERE p."id"=v_item."productId" AND p."businessId"=p_business_id AND p."stock">=v_item."quantity";
        IF NOT FOUND THEN RAISE EXCEPTION 'RESERVED_STOCK_INCONSISTENT: %',v_item."productName"; END IF;
        IF v_item."productVariantId" IS NOT NULL THEN
          UPDATE public."ProductVariant" pv SET "stock"=pv."stock"-v_item."quantity","updatedAt"=NOW()
          WHERE pv."id"=v_item."productVariantId" AND pv."productId"=v_item."productId" AND pv."stock">=v_item."quantity";
          IF NOT FOUND THEN RAISE EXCEPTION 'RESERVED_STOCK_INCONSISTENT: %',v_item."productName"; END IF;
        END IF;
        INSERT INTO public."InventoryMovement"
          ("id","businessId","productId","productVariantId","movementType","quantityDelta","reference","notes","occurredAt","createdAt")
        VALUES (gen_random_uuid()::text,p_business_id,v_item."productId",v_item."productVariantId",'SALE'::"InventoryMovementType",
          -v_item."quantity",p_reference,'Reserved stock converted to a sale when order was confirmed as paid.',NOW(),NOW());
        UPDATE public."InventoryReservation" SET "status"='CONSUMED',"resolvedAt"=NOW()
        WHERE "id"=v_item."reservationId" AND "status"='ACTIVE';
        v_deducted:=TRUE;
      END LOOP;
    ELSE
      -- Compatibility for orders created before reservations were enabled.
      FOR v_item IN
        SELECT oi."productId",oi."productVariantId",oi."quantity",oi."productName"
        FROM public."OrderItem" oi WHERE oi."orderId"=v_order."id" AND oi."productId" IS NOT NULL
        ORDER BY oi."productId",oi."productVariantId"
      LOOP
        UPDATE public."Product" p SET "stock"=p."stock"-v_item."quantity","updatedAt"=NOW()
        WHERE p."id"=v_item."productId" AND p."businessId"=p_business_id AND p."stock">=v_item."quantity";
        IF NOT FOUND THEN RAISE EXCEPTION 'INSUFFICIENT_STOCK: %',v_item."productName"; END IF;
        IF v_item."productVariantId" IS NOT NULL THEN
          UPDATE public."ProductVariant" pv SET "stock"=pv."stock"-v_item."quantity","updatedAt"=NOW()
          WHERE pv."id"=v_item."productVariantId" AND pv."productId"=v_item."productId" AND pv."stock">=v_item."quantity";
          IF NOT FOUND THEN RAISE EXCEPTION 'INSUFFICIENT_STOCK: %',v_item."productName"; END IF;
        END IF;
        INSERT INTO public."InventoryMovement"
          ("id","businessId","productId","productVariantId","movementType","quantityDelta","reference","notes","occurredAt","createdAt")
        VALUES (gen_random_uuid()::text,p_business_id,v_item."productId",v_item."productVariantId",'SALE'::"InventoryMovementType",
          -v_item."quantity",p_reference,'Stock deducted for a legacy order without a reservation.',NOW(),NOW());
        v_deducted:=TRUE;
      END LOOP;
    END IF;
  END IF;

  IF v_order."status"='PENDING_PAYMENT' AND p_status IN ('CANCELLED','REFUND_PENDING','REFUNDED') THEN
    UPDATE public."InventoryReservation" SET "status"='RELEASED',"resolvedAt"=NOW()
    WHERE "orderId"=v_order."id" AND "status"='ACTIVE';
    v_released:=FOUND;
  END IF;

  UPDATE public."Order" SET "status"=p_status,"updatedAt"=NOW() WHERE "id"=v_order."id";
  INSERT INTO public."OrderStatusUpdate" ("id","orderId","status","note","visibleToCustomer","createdAt")
  VALUES (gen_random_uuid()::text,v_order."id",p_status,p_note,p_visible_to_customer,NOW());
  INSERT INTO public."AuditLog" ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
  VALUES (gen_random_uuid()::text,p_business_id,NULL,'CUSTOMER_ORDER_STATUS_UPDATED','Order',v_order."id",
    jsonb_build_object('reference',p_reference,'status',p_status::text,'updatedBy',p_updated_by,'stockDeducted',v_deducted,'reservationReleased',v_released),NOW());
  RETURN QUERY SELECT p_reference,p_status::text,v_deducted,v_released;
END;
$$;
