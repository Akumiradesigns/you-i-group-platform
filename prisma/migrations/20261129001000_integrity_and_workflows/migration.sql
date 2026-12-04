-- Integrity constraints and transactional functions not expressible in Prisma schema.
ALTER TABLE public."FinanceEntry" ADD CONSTRAINT "FinanceEntry_entryType_check" CHECK ("entryType" IN ('REVENUE_RECOGNIZED','CASH_RECEIPT','CREDIT_ISSUED','CREDIT_REPAYMENT','DIRECT_COST','EXPENSE','SUPPLIER_PAYMENT','TALENT_PAYOUT')), ADD CONSTRAINT "FinanceEntry_amountKobo_check" CHECK ("amountKobo" > 0);
ALTER TABLE public."FinanceCreditAllocation" ADD CONSTRAINT "FinanceCreditAllocation_amountKobo_check" CHECK ("amountKobo" > 0), ADD CONSTRAINT "FinanceCreditAllocation_distinct_entries_check" CHECK ("creditEntryId" <> "repaymentEntryId");
ALTER TABLE public."InventoryMovement" ADD CONSTRAINT "InventoryMovement_quantityDelta_check" CHECK ("quantityDelta" <> 0);
ALTER TABLE public."InventoryReservation" ADD CONSTRAINT "InventoryReservation_quantity_check" CHECK ("quantity" > 0), ADD CONSTRAINT "InventoryReservation_status_check" CHECK ("status" IN ('ACTIVE','CONSUMED','RELEASED'));
ALTER TABLE public."BusinessAttachment" ADD CONSTRAINT "BusinessAttachment_sizeBytes_check" CHECK ("sizeBytes" > 0);
ALTER TABLE public."ProjectMilestone" ADD CONSTRAINT "ProjectMilestone_status_check" CHECK ("status" IN ('PLANNED','IN_PROGRESS','COMPLETED','ON_HOLD','CANCELLED')), ADD CONSTRAINT "ProjectMilestone_date_order_check" CHECK ("plannedEndAt" IS NULL OR "plannedStartAt" IS NULL OR "plannedEndAt" >= "plannedStartAt");
ALTER TABLE public."ProjectBillOfQuantities" ADD CONSTRAINT "ProjectBillOfQuantities_revision_check" CHECK ("revision" > 0), ADD CONSTRAINT "ProjectBillOfQuantities_status_check" CHECK ("status" IN ('DRAFT','SUBMITTED','APPROVED','REJECTED')), ADD CONSTRAINT "ProjectBillOfQuantities_totalKobo_check" CHECK ("totalKobo" >= 0);
ALTER TABLE public."ProjectBillOfQuantityItem" ADD CONSTRAINT "ProjectBillOfQuantityItem_quantityMilli_check" CHECK ("quantityMilli" > 0), ADD CONSTRAINT "ProjectBillOfQuantityItem_unitRateKobo_check" CHECK ("unitRateKobo" >= 0), ADD CONSTRAINT "ProjectBillOfQuantityItem_lineTotalKobo_check" CHECK ("lineTotalKobo" >= 0);
ALTER TABLE public."ProjectSupplierQuote" ADD CONSTRAINT "ProjectSupplierQuote_quantityMilli_check" CHECK ("quantityMilli" > 0), ADD CONSTRAINT "ProjectSupplierQuote_unitRateKobo_check" CHECK ("unitRateKobo" >= 0), ADD CONSTRAINT "ProjectSupplierQuote_totalKobo_check" CHECK ("totalKobo" >= 0), ADD CONSTRAINT "ProjectSupplierQuote_status_check" CHECK ("status" IN ('RECEIVED','UNDER_REVIEW','SELECTED','NOT_SELECTED','EXPIRED'));
ALTER TABLE public."ProjectPurchaseOrder" ADD CONSTRAINT "ProjectPurchaseOrder_status_check" CHECK ("status" IN ('DRAFT','APPROVED','SENT','PARTIALLY_RECEIVED','RECEIVED','CANCELLED')), ADD CONSTRAINT "ProjectPurchaseOrder_totalKobo_check" CHECK ("totalKobo" >= 0);
ALTER TABLE public."ProjectPurchaseOrderItem" ADD CONSTRAINT "ProjectPurchaseOrderItem_quantityMilli_check" CHECK ("quantityMilli" > 0), ADD CONSTRAINT "ProjectPurchaseOrderItem_unitRateKobo_check" CHECK ("unitRateKobo" >= 0), ADD CONSTRAINT "ProjectPurchaseOrderItem_lineTotalKobo_check" CHECK ("lineTotalKobo" >= 0), ADD CONSTRAINT "ProjectPurchaseOrderItem_receivedQuantityMilli_check" CHECK ("receivedQuantityMilli" >= 0 AND "receivedQuantityMilli" <= "quantityMilli"), ADD CONSTRAINT "ProjectPurchaseOrderItem_acceptedQuantityMilli_check" CHECK ("acceptedQuantityMilli" >= 0 AND "acceptedQuantityMilli" <= "receivedQuantityMilli");
ALTER TABLE public."ProjectGoodsReceiptItem" ADD CONSTRAINT "ProjectGoodsReceiptItem_quantityMilli_check" CHECK ("quantityMilli" > 0), ADD CONSTRAINT "ProjectGoodsReceiptItem_condition_check" CHECK ("condition" IN ('GOOD','DAMAGED','SHORT','REJECTED')), ADD CONSTRAINT "ProjectGoodsReceiptItem_acceptedQuantityMilli_check" CHECK ("acceptedQuantityMilli" >= 0 AND "acceptedQuantityMilli" <= "quantityMilli");
ALTER TABLE public."ProjectSupplierReturn" ADD CONSTRAINT "ProjectSupplierReturn_status_check" CHECK ("status" IN ('DRAFT','SENT','ACKNOWLEDGED','REPLACEMENT_PENDING','CREDIT_PENDING','CLOSED','CANCELLED'));
ALTER TABLE public."ProjectSupplierReturnItem" ADD CONSTRAINT "ProjectSupplierReturnItem_quantityMilli_check" CHECK ("quantityMilli" > 0);

CREATE OR REPLACE FUNCTION public.allocate_finance_credit(p_id TEXT,p_business_id TEXT,p_credit_entry_id TEXT,p_repayment_entry_id TEXT,p_amount_kobo BIGINT,p_created_by_email TEXT)
RETURNS TABLE("allocationId" TEXT,"amountKobo" TEXT) LANGUAGE plpgsql AS $$
DECLARE v_credit public."FinanceEntry"%ROWTYPE; v_repayment public."FinanceEntry"%ROWTYPE; v_credit_allocated BIGINT; v_repayment_allocated BIGINT;
BEGIN
 IF p_amount_kobo IS NULL OR p_amount_kobo<=0 THEN RAISE EXCEPTION 'Allocation amount must be greater than zero'; END IF;
 SELECT * INTO v_credit FROM public."FinanceEntry" WHERE "id"=p_credit_entry_id AND "businessId"=p_business_id FOR UPDATE;
 IF NOT FOUND OR v_credit."entryType"<>'CREDIT_ISSUED' THEN RAISE EXCEPTION 'Choose a valid credit invoice in this business'; END IF;
 SELECT * INTO v_repayment FROM public."FinanceEntry" WHERE "id"=p_repayment_entry_id AND "businessId"=p_business_id FOR UPDATE;
 IF NOT FOUND OR v_repayment."entryType"<>'CREDIT_REPAYMENT' THEN RAISE EXCEPTION 'Choose a valid repayment in this business'; END IF;
 IF v_credit."currency"<>v_repayment."currency" THEN RAISE EXCEPTION 'Credit and repayment currencies must match'; END IF;
 SELECT COALESCE(SUM("amountKobo"),0) INTO v_credit_allocated FROM public."FinanceCreditAllocation" WHERE "creditEntryId"=p_credit_entry_id;
 SELECT COALESCE(SUM("amountKobo"),0) INTO v_repayment_allocated FROM public."FinanceCreditAllocation" WHERE "repaymentEntryId"=p_repayment_entry_id;
 IF v_credit_allocated+p_amount_kobo>v_credit."amountKobo" THEN RAISE EXCEPTION 'Allocation exceeds the outstanding balance on this credit invoice'; END IF;
 IF v_repayment_allocated+p_amount_kobo>v_repayment."amountKobo" THEN RAISE EXCEPTION 'Allocation exceeds the unallocated amount of this repayment'; END IF;
 INSERT INTO public."FinanceCreditAllocation"("id","businessId","creditEntryId","repaymentEntryId","amountKobo","createdByEmail") VALUES(p_id,p_business_id,p_credit_entry_id,p_repayment_entry_id,p_amount_kobo,p_created_by_email);
 INSERT INTO public."AuditLog"("id","businessId","userId","action","entityType","entityId","metadata","createdAt") VALUES('audit_'||p_id,p_business_id,NULL,'FINANCE_CREDIT_ALLOCATED','FinanceCreditAllocation',p_id,jsonb_build_object('creditEntryId',p_credit_entry_id,'repaymentEntryId',p_repayment_entry_id,'amountKobo',p_amount_kobo::text,'createdBy',p_created_by_email),NOW());
 RETURN QUERY SELECT p_id,p_amount_kobo::text;
END; $$;

CREATE OR REPLACE FUNCTION public.reserve_order_item_stock(p_business_id TEXT,p_order_id TEXT,p_order_item_id TEXT,p_product_id TEXT,p_variant_id TEXT,p_quantity INTEGER)
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE v_product_stock INTEGER; v_variant_stock INTEGER; v_reserved_product BIGINT; v_reserved_variant BIGINT;
BEGIN
 IF p_quantity IS NULL OR p_quantity<=0 THEN RAISE EXCEPTION 'INVALID_RESERVATION_QUANTITY'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public."Order" o JOIN public."OrderItem" oi ON oi."orderId"=o."id" WHERE o."id"=p_order_id AND o."businessId"=p_business_id AND o."status"='PENDING_PAYMENT'::"OrderStatus" AND oi."id"=p_order_item_id AND oi."productId"=p_product_id AND oi."productVariantId" IS NOT DISTINCT FROM p_variant_id AND oi."quantity"=p_quantity) THEN RAISE EXCEPTION 'ORDER_ITEM_RESERVATION_MISMATCH'; END IF;
 SELECT p."stock" INTO v_product_stock FROM public."Product" p WHERE p."id"=p_product_id AND p."businessId"=p_business_id AND p."isActive"=TRUE FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'PRODUCT_UNAVAILABLE'; END IF;
 SELECT COALESCE(SUM(r."quantity"),0) INTO v_reserved_product FROM public."InventoryReservation" r WHERE r."productId"=p_product_id AND r."status"='ACTIVE';
 IF v_product_stock-v_reserved_product<p_quantity THEN RAISE EXCEPTION 'INSUFFICIENT_AVAILABLE_STOCK'; END IF;
 IF p_variant_id IS NOT NULL THEN
  SELECT v."stock" INTO v_variant_stock FROM public."ProductVariant" v WHERE v."id"=p_variant_id AND v."productId"=p_product_id AND v."isActive"=TRUE FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'PRODUCT_OPTION_UNAVAILABLE'; END IF;
  SELECT COALESCE(SUM(r."quantity"),0) INTO v_reserved_variant FROM public."InventoryReservation" r WHERE r."productVariantId"=p_variant_id AND r."status"='ACTIVE';
  IF v_variant_stock-v_reserved_variant<p_quantity THEN RAISE EXCEPTION 'INSUFFICIENT_AVAILABLE_VARIANT_STOCK'; END IF;
 END IF;
 INSERT INTO public."InventoryReservation"("id","businessId","orderId","orderItemId","productId","productVariantId","quantity","status","reservedAt") VALUES(gen_random_uuid()::text,p_business_id,p_order_id,p_order_item_id,p_product_id,p_variant_id,p_quantity,'ACTIVE',NOW());
END; $$;

CREATE OR REPLACE FUNCTION public.update_order_status_with_inventory(p_business_id TEXT,p_reference TEXT,p_status "OrderStatus",p_note TEXT,p_visible_to_customer BOOLEAN,p_updated_by TEXT)
RETURNS TABLE("reference" TEXT,"status" TEXT,"stock_deducted" BOOLEAN,"reservation_released" BOOLEAN) LANGUAGE plpgsql AS $$
DECLARE v_order RECORD; v_item RECORD; v_deducted BOOLEAN:=FALSE; v_released BOOLEAN:=FALSE; v_has_reservations BOOLEAN:=FALSE;
BEGIN
 SELECT o."id",o."businessId",o."reference",o."status" INTO v_order FROM public."Order" o WHERE o."businessId"=p_business_id AND o."reference"=p_reference FOR UPDATE;
 IF NOT FOUND THEN RETURN; END IF;
 IF v_order."status" IN ('CANCELLED','REFUNDED') AND p_status<>v_order."status" THEN RAISE EXCEPTION 'ORDER_CLOSED'; END IF;
 IF v_order."status"<>'PENDING_PAYMENT' AND p_status='PENDING_PAYMENT' THEN RAISE EXCEPTION 'ORDER_STATUS_ROLLBACK_NOT_ALLOWED'; END IF;
 IF v_order."status"='PENDING_PAYMENT' AND p_status IN ('PROCESSING','DISPATCHED','DELIVERED') THEN RAISE EXCEPTION 'PAYMENT_CONFIRMATION_REQUIRED'; END IF;
 IF v_order."status"='PENDING_PAYMENT' AND p_status='PAID' THEN
  SELECT EXISTS(SELECT 1 FROM public."InventoryReservation" r WHERE r."orderId"=v_order."id") INTO v_has_reservations;
  IF v_has_reservations THEN
   IF EXISTS (
    SELECT 1 FROM public."OrderItem" oi
    WHERE oi."orderId"=v_order."id" AND oi."productId" IS NOT NULL
      AND NOT EXISTS (
       SELECT 1 FROM public."InventoryReservation" r
       WHERE r."orderItemId"=oi."id" AND r."orderId"=v_order."id" AND r."status"='ACTIVE'
      )
   ) THEN
    RAISE EXCEPTION 'ORDER_RESERVATION_INCOMPLETE: refusing to mark a partially reserved order as paid';
   END IF;
   FOR v_item IN SELECT r."id" AS "reservationId",r."productId",r."productVariantId",r."quantity",oi."productName" FROM public."InventoryReservation" r JOIN public."OrderItem" oi ON oi."id"=r."orderItemId" WHERE r."orderId"=v_order."id" AND r."status"='ACTIVE' ORDER BY r."productId",r."productVariantId" FOR UPDATE OF r LOOP
    UPDATE public."Product" p SET "stock"=p."stock"-v_item."quantity","updatedAt"=NOW() WHERE p."id"=v_item."productId" AND p."businessId"=p_business_id AND p."stock">=v_item."quantity";
    IF NOT FOUND THEN RAISE EXCEPTION 'RESERVED_STOCK_INCONSISTENT: %',v_item."productName"; END IF;
    IF v_item."productVariantId" IS NOT NULL THEN
     UPDATE public."ProductVariant" pv SET "stock"=pv."stock"-v_item."quantity","updatedAt"=NOW() WHERE pv."id"=v_item."productVariantId" AND pv."productId"=v_item."productId" AND pv."stock">=v_item."quantity";
     IF NOT FOUND THEN RAISE EXCEPTION 'RESERVED_STOCK_INCONSISTENT: %',v_item."productName"; END IF;
    END IF;
    INSERT INTO public."InventoryMovement"("id","businessId","productId","productVariantId","movementType","quantityDelta","reference","notes","occurredAt","createdAt") VALUES(gen_random_uuid()::text,p_business_id,v_item."productId",v_item."productVariantId",'SALE'::"InventoryMovementType",-v_item."quantity",p_reference,'Reserved stock converted to a sale when order was confirmed as paid.',NOW(),NOW());
    UPDATE public."InventoryReservation" SET "status"='CONSUMED',"resolvedAt"=NOW() WHERE "id"=v_item."reservationId" AND "status"='ACTIVE'; v_deducted:=TRUE;
   END LOOP;
  ELSE
   FOR v_item IN SELECT oi."productId",oi."productVariantId",oi."quantity",oi."productName" FROM public."OrderItem" oi WHERE oi."orderId"=v_order."id" AND oi."productId" IS NOT NULL ORDER BY oi."productId",oi."productVariantId" LOOP
    UPDATE public."Product" p SET "stock"=p."stock"-v_item."quantity","updatedAt"=NOW() WHERE p."id"=v_item."productId" AND p."businessId"=p_business_id AND p."stock">=v_item."quantity";
    IF NOT FOUND THEN RAISE EXCEPTION 'INSUFFICIENT_STOCK: %',v_item."productName"; END IF;
    IF v_item."productVariantId" IS NOT NULL THEN
     UPDATE public."ProductVariant" pv SET "stock"=pv."stock"-v_item."quantity","updatedAt"=NOW() WHERE pv."id"=v_item."productVariantId" AND pv."productId"=v_item."productId" AND pv."stock">=v_item."quantity";
     IF NOT FOUND THEN RAISE EXCEPTION 'INSUFFICIENT_STOCK: %',v_item."productName"; END IF;
    END IF;
    INSERT INTO public."InventoryMovement"("id","businessId","productId","productVariantId","movementType","quantityDelta","reference","notes","occurredAt","createdAt") VALUES(gen_random_uuid()::text,p_business_id,v_item."productId",v_item."productVariantId",'SALE'::"InventoryMovementType",-v_item."quantity",p_reference,'Stock deducted for a legacy order without a reservation.',NOW(),NOW()); v_deducted:=TRUE;
   END LOOP;
  END IF;
 END IF;
 IF v_order."status"='PENDING_PAYMENT' AND p_status IN ('CANCELLED','REFUND_PENDING','REFUNDED') THEN
  UPDATE public."InventoryReservation" SET "status"='RELEASED',"resolvedAt"=NOW() WHERE "orderId"=v_order."id" AND "status"='ACTIVE'; v_released:=FOUND;
 END IF;
 UPDATE public."Order" SET "status"=p_status,"updatedAt"=NOW() WHERE "id"=v_order."id";
 INSERT INTO public."OrderStatusUpdate"("id","orderId","status","note","visibleToCustomer","createdAt") VALUES(gen_random_uuid()::text,v_order."id",p_status,p_note,p_visible_to_customer,NOW());
 INSERT INTO public."AuditLog"("id","businessId","userId","action","entityType","entityId","metadata","createdAt") VALUES(gen_random_uuid()::text,p_business_id,NULL,'CUSTOMER_ORDER_STATUS_UPDATED','Order',v_order."id",jsonb_build_object('reference',p_reference,'status',p_status::text,'updatedBy',p_updated_by,'stockDeducted',v_deducted,'reservationReleased',v_released),NOW());
 RETURN QUERY SELECT p_reference,p_status::text,v_deducted,v_released;
END; $$;
