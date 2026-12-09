-- Unpaid orders must never reserve stock. Recheck and deduct stock only when
-- an administrator changes an order from PENDING_PAYMENT to PAID.
-- Legacy InventoryReservation rows are deliberately left untouched.

CREATE OR REPLACE FUNCTION public.update_order_status_with_inventory(
  p_business_id TEXT,
  p_reference TEXT,
  p_status "OrderStatus",
  p_note TEXT,
  p_visible_to_customer BOOLEAN,
  p_updated_by TEXT
)
RETURNS TABLE(
  "reference" TEXT,
  "status" TEXT,
  "stock_deducted" BOOLEAN,
  "reservation_released" BOOLEAN
)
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
   WHERE o."businessId" = p_business_id
     AND o."reference" = p_reference
   FOR UPDATE;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF v_order."status" IN ('CANCELLED', 'REFUNDED') AND p_status <> v_order."status" THEN
    RAISE EXCEPTION 'ORDER_CLOSED';
  END IF;

  IF v_order."status" <> 'PENDING_PAYMENT' AND p_status = 'PENDING_PAYMENT' THEN
    RAISE EXCEPTION 'ORDER_STATUS_ROLLBACK_NOT_ALLOWED';
  END IF;

  IF v_order."status" = 'PENDING_PAYMENT'
     AND p_status IN ('PROCESSING', 'DISPATCHED', 'DELIVERED') THEN
    RAISE EXCEPTION 'PAYMENT_CONFIRMATION_REQUIRED';
  END IF;

  IF v_order."status" = 'PENDING_PAYMENT' AND p_status = 'PAID' THEN
    -- Vehicles are not held for unpaid orders. The first confirmed payment
    -- marks the vehicle sold; another pending order for the same vehicle blocks it.
    FOR v_item IN
      SELECT oi."sku", oi."productName"
        FROM public."OrderItem" oi
       WHERE oi."orderId" = v_order."id"
         AND oi."sku" LIKE 'VEH-%'
       ORDER BY oi."sku"
    LOOP
      UPDATE public."Vehicle" v
         SET "availability" = 'SOLD'::"VehicleAvailability",
             "updatedAt" = NOW()
       WHERE v."id" = SUBSTRING(v_item."sku" FROM 5)
         AND v."businessId" = p_business_id
         AND v."isActive" = TRUE
         AND (
           v."availability" = 'AVAILABLE'::"VehicleAvailability"
           OR (
             v."availability" = 'RESERVED'::"VehicleAvailability"
             AND NOT EXISTS (
               SELECT 1
                 FROM public."OrderItem" other_item
                 JOIN public."Order" other_order ON other_order."id" = other_item."orderId"
                WHERE other_item."sku" = v_item."sku"
                  AND other_order."id" <> v_order."id"
                  AND other_order."status" = 'PENDING_PAYMENT'
             )
           )
         );

      IF NOT FOUND THEN
        RAISE EXCEPTION 'VEHICLE_UNAVAILABLE: %', v_item."productName";
      END IF;
    END LOOP;

    -- Lock/update the parent product first. This serializes concurrent sales
    -- of different variants belonging to the same product.
    FOR v_item IN
      SELECT oi."productId", oi."productVariantId", oi."quantity", oi."productName"
        FROM public."OrderItem" oi
       WHERE oi."orderId" = v_order."id"
         AND oi."productId" IS NOT NULL
       ORDER BY oi."productId", oi."productVariantId"
    LOOP
      UPDATE public."Product" p
         SET "stock" = p."stock" - v_item."quantity",
             "updatedAt" = NOW()
       WHERE p."id" = v_item."productId"
         AND p."businessId" = p_business_id
         AND p."isActive" = TRUE
         AND p."stock" >= v_item."quantity";

      IF NOT FOUND THEN
        RAISE EXCEPTION 'INSUFFICIENT_STOCK: %', v_item."productName";
      END IF;

      IF v_item."productVariantId" IS NOT NULL THEN
        UPDATE public."ProductVariant" pv
           SET "stock" = pv."stock" - v_item."quantity",
               "updatedAt" = NOW()
         WHERE pv."id" = v_item."productVariantId"
           AND pv."productId" = v_item."productId"
           AND pv."isActive" = TRUE
           AND pv."stock" >= v_item."quantity";

        IF NOT FOUND THEN
          RAISE EXCEPTION 'PRODUCT_OPTION_UNAVAILABLE_OR_INSUFFICIENT_STOCK: %', v_item."productName";
        END IF;
      END IF;

      INSERT INTO public."InventoryMovement" (
        "id", "businessId", "productId", "productVariantId",
        "movementType", "quantityDelta", "reference", "notes",
        "occurredAt", "createdAt"
      ) VALUES (
        gen_random_uuid()::TEXT, p_business_id, v_item."productId",
        v_item."productVariantId", 'SALE'::"InventoryMovementType",
        -v_item."quantity", p_reference,
        'Stock deducted after the business confirmed receipt of payment.',
        NOW(), NOW()
      );

      v_deducted := TRUE;
    END LOOP;
  END IF;

  -- No stock is held for unpaid orders. Existing historical reservation rows
  -- are not changed by this function.
  UPDATE public."Order"
     SET "status" = p_status, "updatedAt" = NOW()
   WHERE "id" = v_order."id";

  INSERT INTO public."OrderStatusUpdate" (
    "id", "orderId", "status", "note", "visibleToCustomer", "createdAt"
  ) VALUES (
    gen_random_uuid()::TEXT, v_order."id", p_status, p_note,
    p_visible_to_customer, NOW()
  );

  INSERT INTO public."AuditLog" (
    "id", "businessId", "userId", "action", "entityType",
    "entityId", "metadata", "createdAt"
  ) VALUES (
    gen_random_uuid()::TEXT, p_business_id, NULL,
    'CUSTOMER_ORDER_STATUS_UPDATED', 'Order', v_order."id",
    jsonb_build_object(
      'reference', p_reference,
      'status', p_status::TEXT,
      'updatedBy', p_updated_by,
      'stockDeducted', v_deducted,
      'reservationReleased', FALSE
    ),
    NOW()
  );

  RETURN QUERY SELECT p_reference, p_status::TEXT, v_deducted, FALSE;
END;
$$;
