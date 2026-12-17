DO $$ BEGIN CREATE TYPE "StaffRole" AS ENUM ('GROUP_ADMIN', 'BUSINESS_ADMIN', 'STAFF'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE "OrderStatus" AS ENUM ('PENDING_PAYMENT', 'PAID', 'PROCESSING', 'DISPATCHED', 'DELIVERED', 'CANCELLED', 'REFUND_PENDING', 'REFUNDED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE "PaymentStatus" AS ENUM ('INITIATED', 'PENDING', 'SUCCESSFUL', 'FAILED', 'REFUNDED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE "ServiceRequestStatus" AS ENUM ('ENQUIRY', 'INSPECTION_SCHEDULED', 'INSPECTED', 'QUOTED', 'AWAITING_APPROVAL', 'APPROVED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE "ConversationStatus" AS ENUM ('OPEN', 'ASSIGNED', 'WAITING_FOR_CUSTOMER', 'RESOLVED', 'CLOSED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE "MessageSenderType" AS ENUM ('CUSTOMER', 'STAFF', 'SYSTEM'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE "InventoryMovementType" AS ENUM ('OPENING_BALANCE', 'RESTOCK', 'SALE', 'ADJUSTMENT_INCREASE', 'ADJUSTMENT_DECREASE', 'DAMAGE', 'RETURN', 'MISSING', 'JOB_USAGE', 'TRANSFER_IN', 'TRANSFER_OUT'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE "VehicleCondition" AS ENUM ('BRAND_NEW', 'PRE_ORDER', 'FAIRLY_USED', 'FOREIGN_USED', 'NIGERIAN_USED'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN CREATE TYPE "VehicleAvailability" AS ENUM ('AVAILABLE', 'RESERVED', 'SOLD'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- CreateTable
CREATE TABLE "CustomerTrackingAttempt" (
    "id" TEXT NOT NULL,
    "keyHash" TEXT NOT NULL,
    "windowStartedAt" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "blockedUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomerTrackingAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BusinessNotification" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "recipientNumber" TEXT,
    "payload" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING_CONFIGURATION',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "providerMessageId" TEXT,
    "lastError" TEXT,
    "nextAttemptAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BusinessNotification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AutosCustomer" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "address" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AutosCustomer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AutosSale" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "salePriceKobo" BIGINT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "saleDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AutosSale_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AutosSalePayment" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "saleId" TEXT NOT NULL,
    "amountKobo" BIGINT NOT NULL,
    "paymentMethod" TEXT,
    "reference" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AutosSalePayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AutosVehicleCost" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "costType" TEXT NOT NULL,
    "supplier" TEXT,
    "description" TEXT NOT NULL,
    "amountKobo" BIGINT NOT NULL,
    "costDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reference" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AutosVehicleCost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderStatusUpdate" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "status" "OrderStatus" NOT NULL,
    "note" TEXT,
    "visibleToCustomer" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderStatusUpdate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinanceEntry" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "createdByUserId" TEXT,
    "entryType" TEXT NOT NULL,
    "amountKobo" BIGINT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'NGN',
    "description" TEXT NOT NULL,
    "customerName" TEXT,
    "customerPhone" TEXT,
    "supplierName" TEXT,
    "reference" TEXT,
    "paymentMethod" TEXT,
    "status" TEXT NOT NULL DEFAULT 'RECORDED',
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dueAt" TIMESTAMP(3),
    "relatedEntityType" TEXT,
    "relatedEntityId" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinanceEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinanceCreditAllocation" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "creditEntryId" TEXT NOT NULL,
    "repaymentEntryId" TEXT NOT NULL,
    "amountKobo" BIGINT NOT NULL,
    "createdByEmail" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FinanceCreditAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InventoryReservation" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "orderItemId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "productVariantId" TEXT,
    "quantity" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "reservedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "InventoryReservation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InventoryMovement" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "productVariantId" TEXT,
    "serviceRequestId" TEXT,
    "movementType" "InventoryMovementType" NOT NULL,
    "quantityDelta" INTEGER NOT NULL,
    "reference" TEXT,
    "notes" TEXT,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InventoryMovement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectMilestone" (
    "id" TEXT NOT NULL,
    "serviceRequestId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PLANNED',
    "plannedStartAt" TIMESTAMP(3),
    "plannedEndAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectMilestone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectBillOfQuantities" (
    "id" TEXT NOT NULL,
    "serviceRequestId" TEXT NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "notes" TEXT,
    "totalKobo" BIGINT NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectBillOfQuantities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectBillOfQuantityItem" (
    "id" TEXT NOT NULL,
    "billOfQuantitiesId" TEXT NOT NULL,
    "itemCode" TEXT,
    "description" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "quantityMilli" INTEGER NOT NULL,
    "unitRateKobo" BIGINT NOT NULL,
    "lineTotalKobo" BIGINT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectBillOfQuantityItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectSupplierQuote" (
    "id" TEXT NOT NULL,
    "serviceRequestId" TEXT NOT NULL,
    "billItemId" TEXT,
    "supplierName" TEXT NOT NULL,
    "supplierPhone" TEXT,
    "quoteReference" TEXT,
    "description" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "quantityMilli" INTEGER NOT NULL,
    "unitRateKobo" BIGINT NOT NULL,
    "totalKobo" BIGINT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'RECEIVED',
    "quotedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validUntil" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectSupplierQuote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectPurchaseOrder" (
    "id" TEXT NOT NULL,
    "serviceRequestId" TEXT NOT NULL,
    "purchaseOrderNumber" TEXT NOT NULL,
    "supplierName" TEXT NOT NULL,
    "supplierPhone" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "totalKobo" BIGINT NOT NULL DEFAULT 0,
    "notes" TEXT,
    "orderedAt" TIMESTAMP(3),
    "expectedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectPurchaseOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectPurchaseOrderItem" (
    "id" TEXT NOT NULL,
    "purchaseOrderId" TEXT NOT NULL,
    "supplierQuoteId" TEXT,
    "description" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "quantityMilli" INTEGER NOT NULL,
    "unitRateKobo" BIGINT NOT NULL,
    "lineTotalKobo" BIGINT NOT NULL,
    "receivedQuantityMilli" INTEGER NOT NULL DEFAULT 0,
    "acceptedQuantityMilli" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectPurchaseOrderItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectGoodsReceipt" (
    "id" TEXT NOT NULL,
    "purchaseOrderId" TEXT NOT NULL,
    "receiptReference" TEXT,
    "deliveryNoteNumber" TEXT,
    "receivedByEmail" TEXT NOT NULL,
    "notes" TEXT,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProjectGoodsReceipt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectGoodsReceiptItem" (
    "id" TEXT NOT NULL,
    "goodsReceiptId" TEXT NOT NULL,
    "purchaseOrderItemId" TEXT NOT NULL,
    "quantityMilli" INTEGER NOT NULL,
    "acceptedQuantityMilli" INTEGER NOT NULL DEFAULT 0,
    "condition" TEXT NOT NULL DEFAULT 'GOOD',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProjectGoodsReceiptItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectSupplierReturn" (
    "id" TEXT NOT NULL,
    "purchaseOrderId" TEXT NOT NULL,
    "returnReference" TEXT NOT NULL,
    "supplierName" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "reason" TEXT NOT NULL,
    "resolution" TEXT,
    "notes" TEXT,
    "createdByEmail" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectSupplierReturn_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectSupplierReturnItem" (
    "id" TEXT NOT NULL,
    "supplierReturnId" TEXT NOT NULL,
    "purchaseOrderItemId" TEXT NOT NULL,
    "quantityMilli" INTEGER NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProjectSupplierReturnItem_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Vehicle" ADD COLUMN IF NOT EXISTS "purchaseCostKobo" BIGINT NOT NULL DEFAULT 0;
ALTER TABLE "Vehicle" ADD COLUMN IF NOT EXISTS "soldPriceKobo" BIGINT;
ALTER TABLE "Vehicle" ADD COLUMN IF NOT EXISTS "saleDate" TIMESTAMP(3);
ALTER TABLE "OrderItem" ADD COLUMN IF NOT EXISTS "productVariantId" TEXT;
ALTER TABLE "ServiceRequest" ADD COLUMN IF NOT EXISTS "customerAddress" TEXT NOT NULL DEFAULT '';

CREATE UNIQUE INDEX IF NOT EXISTS "Business_slug_key" ON "Business"("slug");

CREATE UNIQUE INDEX IF NOT EXISTS "CustomerTrackingAttempt_keyHash_key" ON "CustomerTrackingAttempt"("keyHash");

CREATE INDEX IF NOT EXISTS "CustomerTrackingAttempt_blockedUntil_idx" ON "CustomerTrackingAttempt"("blockedUntil");

CREATE INDEX IF NOT EXISTS "CustomerTrackingAttempt_updatedAt_idx" ON "CustomerTrackingAttempt"("updatedAt");

CREATE INDEX IF NOT EXISTS "BusinessNotification_businessId_status_createdAt_idx" ON "BusinessNotification"("businessId", "status", "createdAt");

CREATE INDEX IF NOT EXISTS "BusinessNotification_status_nextAttemptAt_idx" ON "BusinessNotification"("status", "nextAttemptAt");

CREATE UNIQUE INDEX IF NOT EXISTS "BusinessPaymentSettings_businessId_key" ON "BusinessPaymentSettings"("businessId");

CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");

CREATE INDEX IF NOT EXISTS "BusinessMembership_businessId_role_idx" ON "BusinessMembership"("businessId", "role");

CREATE UNIQUE INDEX IF NOT EXISTS "BusinessMembership_userId_businessId_key" ON "BusinessMembership"("userId", "businessId");

CREATE INDEX IF NOT EXISTS "Vehicle_businessId_availability_isActive_idx" ON "Vehicle"("businessId", "availability", "isActive");

CREATE INDEX IF NOT EXISTS "Vehicle_make_model_year_idx" ON "Vehicle"("make", "model", "year");

CREATE INDEX IF NOT EXISTS "Vehicle_priceKobo_idx" ON "Vehicle"("priceKobo");

CREATE INDEX IF NOT EXISTS "AutosCustomer_businessId_phone_idx" ON "AutosCustomer"("businessId", "phone");

CREATE INDEX IF NOT EXISTS "AutosCustomer_businessId_fullName_idx" ON "AutosCustomer"("businessId", "fullName");

CREATE INDEX IF NOT EXISTS "AutosCustomer_email_idx" ON "AutosCustomer"("email");

CREATE INDEX IF NOT EXISTS "AutosSale_businessId_status_saleDate_idx" ON "AutosSale"("businessId", "status", "saleDate");

CREATE INDEX IF NOT EXISTS "AutosSale_vehicleId_status_idx" ON "AutosSale"("vehicleId", "status");

CREATE INDEX IF NOT EXISTS "AutosSale_customerId_saleDate_idx" ON "AutosSale"("customerId", "saleDate");

CREATE INDEX IF NOT EXISTS "AutosSalePayment_businessId_createdAt_idx" ON "AutosSalePayment"("businessId", "createdAt");

CREATE INDEX IF NOT EXISTS "AutosSalePayment_saleId_createdAt_idx" ON "AutosSalePayment"("saleId", "createdAt");

CREATE INDEX IF NOT EXISTS "AutosVehicleCost_businessId_costDate_idx" ON "AutosVehicleCost"("businessId", "costDate");

CREATE INDEX IF NOT EXISTS "AutosVehicleCost_vehicleId_costDate_idx" ON "AutosVehicleCost"("vehicleId", "costDate");

CREATE INDEX IF NOT EXISTS "Customer_phone_idx" ON "Customer"("phone");

CREATE INDEX IF NOT EXISTS "Customer_email_idx" ON "Customer"("email");

CREATE INDEX IF NOT EXISTS "Category_businessId_idx" ON "Category"("businessId");

CREATE UNIQUE INDEX IF NOT EXISTS "Category_businessId_slug_key" ON "Category"("businessId", "slug");

CREATE INDEX IF NOT EXISTS "Product_businessId_isActive_idx" ON "Product"("businessId", "isActive");

CREATE INDEX IF NOT EXISTS "Product_categoryId_idx" ON "Product"("categoryId");

CREATE UNIQUE INDEX IF NOT EXISTS "Product_businessId_sku_key" ON "Product"("businessId", "sku");

CREATE INDEX IF NOT EXISTS "ProductVariant_productId_isActive_idx" ON "ProductVariant"("productId", "isActive");

CREATE UNIQUE INDEX IF NOT EXISTS "ProductVariant_productId_sku_key" ON "ProductVariant"("productId", "sku");

CREATE INDEX IF NOT EXISTS "Order_businessId_status_createdAt_idx" ON "Order"("businessId", "status", "createdAt");

CREATE INDEX IF NOT EXISTS "Order_customerPhone_reference_idx" ON "Order"("customerPhone", "reference");

CREATE INDEX IF NOT EXISTS "Order_paymentExpiresAt_idx" ON "Order"("paymentExpiresAt");

CREATE INDEX IF NOT EXISTS "Order_paymentReportedAt_idx" ON "Order"("paymentReportedAt");

CREATE UNIQUE INDEX IF NOT EXISTS "Order_businessId_reference_key" ON "Order"("businessId", "reference");

CREATE INDEX IF NOT EXISTS "OrderStatusUpdate_orderId_createdAt_idx" ON "OrderStatusUpdate"("orderId", "createdAt");

CREATE INDEX IF NOT EXISTS "OrderStatusUpdate_visibleToCustomer_createdAt_idx" ON "OrderStatusUpdate"("visibleToCustomer", "createdAt");

CREATE INDEX IF NOT EXISTS "ServiceRequest_businessId_status_createdAt_idx" ON "ServiceRequest"("businessId", "status", "createdAt");

CREATE INDEX IF NOT EXISTS "ServiceRequest_customerPhone_reference_idx" ON "ServiceRequest"("customerPhone", "reference");

CREATE UNIQUE INDEX IF NOT EXISTS "ServiceRequest_businessId_reference_key" ON "ServiceRequest"("businessId", "reference");

CREATE INDEX IF NOT EXISTS "ProjectUpdate_serviceRequestId_createdAt_idx" ON "ProjectUpdate"("serviceRequestId", "createdAt");

CREATE UNIQUE INDEX IF NOT EXISTS "Payment_providerReference_key" ON "Payment"("providerReference");

CREATE INDEX IF NOT EXISTS "Payment_orderId_status_idx" ON "Payment"("orderId", "status");

CREATE INDEX IF NOT EXISTS "Payment_serviceRequestId_status_idx" ON "Payment"("serviceRequestId", "status");

CREATE UNIQUE INDEX IF NOT EXISTS "Conversation_guestAccessTokenHash_key" ON "Conversation"("guestAccessTokenHash");

CREATE INDEX IF NOT EXISTS "Conversation_businessId_status_updatedAt_idx" ON "Conversation"("businessId", "status", "updatedAt");

CREATE INDEX IF NOT EXISTS "ChatMessage_conversationId_createdAt_idx" ON "ChatMessage"("conversationId", "createdAt");

CREATE INDEX IF NOT EXISTS "AuditLog_businessId_createdAt_idx" ON "AuditLog"("businessId", "createdAt");

CREATE INDEX IF NOT EXISTS "AuditLog_userId_createdAt_idx" ON "AuditLog"("userId", "createdAt");

CREATE INDEX IF NOT EXISTS "ManagementTalent_businessId_status_idx" ON "ManagementTalent"("businessId", "status");

CREATE INDEX IF NOT EXISTS "ManagementTalent_businessId_displayName_idx" ON "ManagementTalent"("businessId", "displayName");

CREATE INDEX IF NOT EXISTS "ManagementClient_businessId_status_idx" ON "ManagementClient"("businessId", "status");

CREATE INDEX IF NOT EXISTS "ManagementClient_businessId_companyName_idx" ON "ManagementClient"("businessId", "companyName");

CREATE INDEX IF NOT EXISTS "ManagementBooking_businessId_status_idx" ON "ManagementBooking"("businessId", "status");

CREATE INDEX IF NOT EXISTS "ManagementBooking_businessId_clientId_idx" ON "ManagementBooking"("businessId", "clientId");

CREATE INDEX IF NOT EXISTS "ManagementBooking_businessId_talentId_idx" ON "ManagementBooking"("businessId", "talentId");

CREATE INDEX IF NOT EXISTS "ManagementContract_businessId_status_idx" ON "ManagementContract"("businessId", "status");

CREATE INDEX IF NOT EXISTS "ManagementContract_businessId_bookingId_idx" ON "ManagementContract"("businessId", "bookingId");

CREATE INDEX IF NOT EXISTS "ManagementPayment_businessId_status_idx" ON "ManagementPayment"("businessId", "status");

CREATE INDEX IF NOT EXISTS "ManagementPayment_businessId_bookingId_idx" ON "ManagementPayment"("businessId", "bookingId");

CREATE INDEX IF NOT EXISTS "FinanceEntry_businessId_entryType_occurredAt_idx" ON "FinanceEntry"("businessId", "entryType", "occurredAt");

CREATE INDEX IF NOT EXISTS "FinanceEntry_businessId_status_dueAt_idx" ON "FinanceEntry"("businessId", "status", "dueAt");

CREATE INDEX IF NOT EXISTS "FinanceEntry_businessId_customerPhone_occurredAt_idx" ON "FinanceEntry"("businessId", "customerPhone", "occurredAt");

CREATE INDEX IF NOT EXISTS "FinanceEntry_businessId_relatedEntityType_relatedEntityId_idx" ON "FinanceEntry"("businessId", "relatedEntityType", "relatedEntityId");

CREATE INDEX IF NOT EXISTS "FinanceCreditAllocation_businessId_creditEntryId_createdAt_idx" ON "FinanceCreditAllocation"("businessId", "creditEntryId", "createdAt");

CREATE INDEX IF NOT EXISTS "FinanceCreditAllocation_businessId_repaymentEntryId_created_idx" ON "FinanceCreditAllocation"("businessId", "repaymentEntryId", "createdAt");

CREATE UNIQUE INDEX IF NOT EXISTS "InventoryReservation_orderItemId_key" ON "InventoryReservation"("orderItemId");

CREATE INDEX IF NOT EXISTS "InventoryReservation_businessId_status_reservedAt_idx" ON "InventoryReservation"("businessId", "status", "reservedAt");

CREATE INDEX IF NOT EXISTS "InventoryReservation_productId_status_idx" ON "InventoryReservation"("productId", "status");

CREATE INDEX IF NOT EXISTS "InventoryReservation_productVariantId_status_idx" ON "InventoryReservation"("productVariantId", "status");

CREATE INDEX IF NOT EXISTS "InventoryReservation_orderId_status_idx" ON "InventoryReservation"("orderId", "status");

CREATE INDEX IF NOT EXISTS "InventoryMovement_businessId_occurredAt_idx" ON "InventoryMovement"("businessId", "occurredAt");

CREATE INDEX IF NOT EXISTS "InventoryMovement_productId_occurredAt_idx" ON "InventoryMovement"("productId", "occurredAt");

CREATE INDEX IF NOT EXISTS "InventoryMovement_productVariantId_occurredAt_idx" ON "InventoryMovement"("productVariantId", "occurredAt");

CREATE INDEX IF NOT EXISTS "InventoryMovement_serviceRequestId_occurredAt_idx" ON "InventoryMovement"("serviceRequestId", "occurredAt");

CREATE INDEX IF NOT EXISTS "InventoryMovement_businessId_movementType_occurredAt_idx" ON "InventoryMovement"("businessId", "movementType", "occurredAt");

CREATE UNIQUE INDEX IF NOT EXISTS "BusinessAttachment_storageKey_key" ON "BusinessAttachment"("storageKey");

CREATE INDEX IF NOT EXISTS "BusinessAttachment_businessId_category_createdAt_idx" ON "BusinessAttachment"("businessId", "category", "createdAt");

CREATE INDEX IF NOT EXISTS "BusinessAttachment_businessId_relatedEntityType_relatedEnti_idx" ON "BusinessAttachment"("businessId", "relatedEntityType", "relatedEntityId");

CREATE INDEX IF NOT EXISTS "ProjectMilestone_serviceRequestId_sortOrder_plannedStartAt_idx" ON "ProjectMilestone"("serviceRequestId", "sortOrder", "plannedStartAt");

CREATE INDEX IF NOT EXISTS "ProjectMilestone_serviceRequestId_status_idx" ON "ProjectMilestone"("serviceRequestId", "status");

CREATE INDEX IF NOT EXISTS "ProjectBillOfQuantities_serviceRequestId_status_idx" ON "ProjectBillOfQuantities"("serviceRequestId", "status");

CREATE UNIQUE INDEX IF NOT EXISTS "ProjectBillOfQuantities_serviceRequestId_revision_key" ON "ProjectBillOfQuantities"("serviceRequestId", "revision");

CREATE INDEX IF NOT EXISTS "ProjectBillOfQuantityItem_billOfQuantitiesId_sortOrder_crea_idx" ON "ProjectBillOfQuantityItem"("billOfQuantitiesId", "sortOrder", "createdAt");

CREATE INDEX IF NOT EXISTS "ProjectSupplierQuote_serviceRequestId_status_quotedAt_idx" ON "ProjectSupplierQuote"("serviceRequestId", "status", "quotedAt");

CREATE INDEX IF NOT EXISTS "ProjectSupplierQuote_billItemId_status_idx" ON "ProjectSupplierQuote"("billItemId", "status");

CREATE INDEX IF NOT EXISTS "ProjectSupplierQuote_serviceRequestId_supplierName_idx" ON "ProjectSupplierQuote"("serviceRequestId", "supplierName");

CREATE UNIQUE INDEX IF NOT EXISTS "ProjectPurchaseOrder_purchaseOrderNumber_key" ON "ProjectPurchaseOrder"("purchaseOrderNumber");

CREATE INDEX IF NOT EXISTS "ProjectPurchaseOrder_serviceRequestId_status_createdAt_idx" ON "ProjectPurchaseOrder"("serviceRequestId", "status", "createdAt");

CREATE INDEX IF NOT EXISTS "ProjectPurchaseOrder_supplierName_status_idx" ON "ProjectPurchaseOrder"("supplierName", "status");

CREATE INDEX IF NOT EXISTS "ProjectPurchaseOrderItem_purchaseOrderId_createdAt_idx" ON "ProjectPurchaseOrderItem"("purchaseOrderId", "createdAt");

CREATE INDEX IF NOT EXISTS "ProjectPurchaseOrderItem_supplierQuoteId_idx" ON "ProjectPurchaseOrderItem"("supplierQuoteId");

CREATE INDEX IF NOT EXISTS "ProjectGoodsReceipt_purchaseOrderId_receivedAt_idx" ON "ProjectGoodsReceipt"("purchaseOrderId", "receivedAt");

CREATE INDEX IF NOT EXISTS "ProjectGoodsReceiptItem_goodsReceiptId_idx" ON "ProjectGoodsReceiptItem"("goodsReceiptId");

CREATE INDEX IF NOT EXISTS "ProjectGoodsReceiptItem_purchaseOrderItemId_createdAt_idx" ON "ProjectGoodsReceiptItem"("purchaseOrderItemId", "createdAt");

CREATE UNIQUE INDEX IF NOT EXISTS "ProjectSupplierReturn_returnReference_key" ON "ProjectSupplierReturn"("returnReference");

CREATE INDEX IF NOT EXISTS "ProjectSupplierReturn_purchaseOrderId_status_createdAt_idx" ON "ProjectSupplierReturn"("purchaseOrderId", "status", "createdAt");

CREATE INDEX IF NOT EXISTS "ProjectSupplierReturnItem_supplierReturnId_idx" ON "ProjectSupplierReturnItem"("supplierReturnId");

CREATE INDEX IF NOT EXISTS "ProjectSupplierReturnItem_purchaseOrderItemId_createdAt_idx" ON "ProjectSupplierReturnItem"("purchaseOrderItemId", "createdAt");

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='BusinessNotification_businessId_fkey') THEN ALTER TABLE "BusinessNotification" ADD CONSTRAINT "BusinessNotification_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='BusinessPaymentSettings_businessId_fkey') THEN ALTER TABLE "BusinessPaymentSettings" ADD CONSTRAINT "BusinessPaymentSettings_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='BusinessMembership_userId_fkey') THEN ALTER TABLE "BusinessMembership" ADD CONSTRAINT "BusinessMembership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='BusinessMembership_businessId_fkey') THEN ALTER TABLE "BusinessMembership" ADD CONSTRAINT "BusinessMembership_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='Vehicle_businessId_fkey') THEN ALTER TABLE "Vehicle" ADD CONSTRAINT "Vehicle_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='AutosCustomer_businessId_fkey') THEN ALTER TABLE "AutosCustomer" ADD CONSTRAINT "AutosCustomer_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='AutosSale_businessId_fkey') THEN ALTER TABLE "AutosSale" ADD CONSTRAINT "AutosSale_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='AutosSale_vehicleId_fkey') THEN ALTER TABLE "AutosSale" ADD CONSTRAINT "AutosSale_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE RESTRICT ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='AutosSale_customerId_fkey') THEN ALTER TABLE "AutosSale" ADD CONSTRAINT "AutosSale_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "AutosCustomer"("id") ON DELETE RESTRICT ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='AutosSalePayment_businessId_fkey') THEN ALTER TABLE "AutosSalePayment" ADD CONSTRAINT "AutosSalePayment_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='AutosSalePayment_saleId_fkey') THEN ALTER TABLE "AutosSalePayment" ADD CONSTRAINT "AutosSalePayment_saleId_fkey" FOREIGN KEY ("saleId") REFERENCES "AutosSale"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='AutosVehicleCost_businessId_fkey') THEN ALTER TABLE "AutosVehicleCost" ADD CONSTRAINT "AutosVehicleCost_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='AutosVehicleCost_vehicleId_fkey') THEN ALTER TABLE "AutosVehicleCost" ADD CONSTRAINT "AutosVehicleCost_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='VehicleImage_vehicleId_fkey') THEN ALTER TABLE "VehicleImage" ADD CONSTRAINT "VehicleImage_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='Category_businessId_fkey') THEN ALTER TABLE "Category" ADD CONSTRAINT "Category_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='Product_businessId_fkey') THEN ALTER TABLE "Product" ADD CONSTRAINT "Product_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='Product_categoryId_fkey') THEN ALTER TABLE "Product" ADD CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ProductVariant_productId_fkey') THEN ALTER TABLE "ProductVariant" ADD CONSTRAINT "ProductVariant_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ProductImage_productId_fkey') THEN ALTER TABLE "ProductImage" ADD CONSTRAINT "ProductImage_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='Order_businessId_fkey') THEN ALTER TABLE "Order" ADD CONSTRAINT "Order_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='Order_customerId_fkey') THEN ALTER TABLE "Order" ADD CONSTRAINT "Order_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='Order_createdByUserId_fkey') THEN ALTER TABLE "Order" ADD CONSTRAINT "Order_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='OrderStatusUpdate_orderId_fkey') THEN ALTER TABLE "OrderStatusUpdate" ADD CONSTRAINT "OrderStatusUpdate_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='OrderItem_orderId_fkey') THEN ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='OrderItem_productId_fkey') THEN ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='OrderItem_productVariantId_fkey') THEN ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_productVariantId_fkey" FOREIGN KEY ("productVariantId") REFERENCES "ProductVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ServiceRequest_businessId_fkey') THEN ALTER TABLE "ServiceRequest" ADD CONSTRAINT "ServiceRequest_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ServiceRequest_customerId_fkey') THEN ALTER TABLE "ServiceRequest" ADD CONSTRAINT "ServiceRequest_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ProjectUpdate_serviceRequestId_fkey') THEN ALTER TABLE "ProjectUpdate" ADD CONSTRAINT "ProjectUpdate_serviceRequestId_fkey" FOREIGN KEY ("serviceRequestId") REFERENCES "ServiceRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='Payment_orderId_fkey') THEN ALTER TABLE "Payment" ADD CONSTRAINT "Payment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='Payment_serviceRequestId_fkey') THEN ALTER TABLE "Payment" ADD CONSTRAINT "Payment_serviceRequestId_fkey" FOREIGN KEY ("serviceRequestId") REFERENCES "ServiceRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='Conversation_businessId_fkey') THEN ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='Conversation_customerId_fkey') THEN ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='Conversation_orderId_fkey') THEN ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='Conversation_serviceRequestId_fkey') THEN ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_serviceRequestId_fkey" FOREIGN KEY ("serviceRequestId") REFERENCES "ServiceRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='Conversation_assignedToId_fkey') THEN ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ChatMessage_conversationId_fkey') THEN ALTER TABLE "ChatMessage" ADD CONSTRAINT "ChatMessage_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ChatMessage_senderUserId_fkey') THEN ALTER TABLE "ChatMessage" ADD CONSTRAINT "ChatMessage_senderUserId_fkey" FOREIGN KEY ("senderUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='AuditLog_businessId_fkey') THEN ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='AuditLog_userId_fkey') THEN ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ManagementTalent_businessId_fkey') THEN ALTER TABLE "ManagementTalent" ADD CONSTRAINT "ManagementTalent_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ManagementClient_businessId_fkey') THEN ALTER TABLE "ManagementClient" ADD CONSTRAINT "ManagementClient_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ManagementBooking_businessId_fkey') THEN ALTER TABLE "ManagementBooking" ADD CONSTRAINT "ManagementBooking_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ManagementBooking_clientId_fkey') THEN ALTER TABLE "ManagementBooking" ADD CONSTRAINT "ManagementBooking_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "ManagementClient"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ManagementBooking_talentId_fkey') THEN ALTER TABLE "ManagementBooking" ADD CONSTRAINT "ManagementBooking_talentId_fkey" FOREIGN KEY ("talentId") REFERENCES "ManagementTalent"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ManagementContract_businessId_fkey') THEN ALTER TABLE "ManagementContract" ADD CONSTRAINT "ManagementContract_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ManagementContract_clientId_fkey') THEN ALTER TABLE "ManagementContract" ADD CONSTRAINT "ManagementContract_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "ManagementClient"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ManagementContract_bookingId_fkey') THEN ALTER TABLE "ManagementContract" ADD CONSTRAINT "ManagementContract_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "ManagementBooking"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ManagementPayment_businessId_fkey') THEN ALTER TABLE "ManagementPayment" ADD CONSTRAINT "ManagementPayment_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ManagementPayment_clientId_fkey') THEN ALTER TABLE "ManagementPayment" ADD CONSTRAINT "ManagementPayment_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "ManagementClient"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ManagementPayment_bookingId_fkey') THEN ALTER TABLE "ManagementPayment" ADD CONSTRAINT "ManagementPayment_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "ManagementBooking"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ManagementPayment_contractId_fkey') THEN ALTER TABLE "ManagementPayment" ADD CONSTRAINT "ManagementPayment_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "ManagementContract"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='FinanceEntry_businessId_fkey') THEN ALTER TABLE "FinanceEntry" ADD CONSTRAINT "FinanceEntry_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='FinanceEntry_createdByUserId_fkey') THEN ALTER TABLE "FinanceEntry" ADD CONSTRAINT "FinanceEntry_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='FinanceCreditAllocation_businessId_fkey') THEN ALTER TABLE "FinanceCreditAllocation" ADD CONSTRAINT "FinanceCreditAllocation_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='FinanceCreditAllocation_creditEntryId_fkey') THEN ALTER TABLE "FinanceCreditAllocation" ADD CONSTRAINT "FinanceCreditAllocation_creditEntryId_fkey" FOREIGN KEY ("creditEntryId") REFERENCES "FinanceEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='FinanceCreditAllocation_repaymentEntryId_fkey') THEN ALTER TABLE "FinanceCreditAllocation" ADD CONSTRAINT "FinanceCreditAllocation_repaymentEntryId_fkey" FOREIGN KEY ("repaymentEntryId") REFERENCES "FinanceEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='InventoryReservation_businessId_fkey') THEN ALTER TABLE "InventoryReservation" ADD CONSTRAINT "InventoryReservation_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='InventoryReservation_orderId_fkey') THEN ALTER TABLE "InventoryReservation" ADD CONSTRAINT "InventoryReservation_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='InventoryReservation_orderItemId_fkey') THEN ALTER TABLE "InventoryReservation" ADD CONSTRAINT "InventoryReservation_orderItemId_fkey" FOREIGN KEY ("orderItemId") REFERENCES "OrderItem"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='InventoryReservation_productId_fkey') THEN ALTER TABLE "InventoryReservation" ADD CONSTRAINT "InventoryReservation_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='InventoryReservation_productVariantId_fkey') THEN ALTER TABLE "InventoryReservation" ADD CONSTRAINT "InventoryReservation_productVariantId_fkey" FOREIGN KEY ("productVariantId") REFERENCES "ProductVariant"("id") ON DELETE RESTRICT ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='InventoryMovement_businessId_fkey') THEN ALTER TABLE "InventoryMovement" ADD CONSTRAINT "InventoryMovement_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='InventoryMovement_productId_fkey') THEN ALTER TABLE "InventoryMovement" ADD CONSTRAINT "InventoryMovement_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='InventoryMovement_productVariantId_fkey') THEN ALTER TABLE "InventoryMovement" ADD CONSTRAINT "InventoryMovement_productVariantId_fkey" FOREIGN KEY ("productVariantId") REFERENCES "ProductVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='InventoryMovement_serviceRequestId_fkey') THEN ALTER TABLE "InventoryMovement" ADD CONSTRAINT "InventoryMovement_serviceRequestId_fkey" FOREIGN KEY ("serviceRequestId") REFERENCES "ServiceRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='BusinessAttachment_businessId_fkey') THEN ALTER TABLE "BusinessAttachment" ADD CONSTRAINT "BusinessAttachment_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ProjectMilestone_serviceRequestId_fkey') THEN ALTER TABLE "ProjectMilestone" ADD CONSTRAINT "ProjectMilestone_serviceRequestId_fkey" FOREIGN KEY ("serviceRequestId") REFERENCES "ServiceRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ProjectBillOfQuantities_serviceRequestId_fkey') THEN ALTER TABLE "ProjectBillOfQuantities" ADD CONSTRAINT "ProjectBillOfQuantities_serviceRequestId_fkey" FOREIGN KEY ("serviceRequestId") REFERENCES "ServiceRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ProjectBillOfQuantityItem_billOfQuantitiesId_fkey') THEN ALTER TABLE "ProjectBillOfQuantityItem" ADD CONSTRAINT "ProjectBillOfQuantityItem_billOfQuantitiesId_fkey" FOREIGN KEY ("billOfQuantitiesId") REFERENCES "ProjectBillOfQuantities"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ProjectSupplierQuote_serviceRequestId_fkey') THEN ALTER TABLE "ProjectSupplierQuote" ADD CONSTRAINT "ProjectSupplierQuote_serviceRequestId_fkey" FOREIGN KEY ("serviceRequestId") REFERENCES "ServiceRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ProjectSupplierQuote_billItemId_fkey') THEN ALTER TABLE "ProjectSupplierQuote" ADD CONSTRAINT "ProjectSupplierQuote_billItemId_fkey" FOREIGN KEY ("billItemId") REFERENCES "ProjectBillOfQuantityItem"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ProjectPurchaseOrder_serviceRequestId_fkey') THEN ALTER TABLE "ProjectPurchaseOrder" ADD CONSTRAINT "ProjectPurchaseOrder_serviceRequestId_fkey" FOREIGN KEY ("serviceRequestId") REFERENCES "ServiceRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ProjectPurchaseOrderItem_purchaseOrderId_fkey') THEN ALTER TABLE "ProjectPurchaseOrderItem" ADD CONSTRAINT "ProjectPurchaseOrderItem_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "ProjectPurchaseOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ProjectPurchaseOrderItem_supplierQuoteId_fkey') THEN ALTER TABLE "ProjectPurchaseOrderItem" ADD CONSTRAINT "ProjectPurchaseOrderItem_supplierQuoteId_fkey" FOREIGN KEY ("supplierQuoteId") REFERENCES "ProjectSupplierQuote"("id") ON DELETE SET NULL ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ProjectGoodsReceipt_purchaseOrderId_fkey') THEN ALTER TABLE "ProjectGoodsReceipt" ADD CONSTRAINT "ProjectGoodsReceipt_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "ProjectPurchaseOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ProjectGoodsReceiptItem_goodsReceiptId_fkey') THEN ALTER TABLE "ProjectGoodsReceiptItem" ADD CONSTRAINT "ProjectGoodsReceiptItem_goodsReceiptId_fkey" FOREIGN KEY ("goodsReceiptId") REFERENCES "ProjectGoodsReceipt"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ProjectGoodsReceiptItem_purchaseOrderItemId_fkey') THEN ALTER TABLE "ProjectGoodsReceiptItem" ADD CONSTRAINT "ProjectGoodsReceiptItem_purchaseOrderItemId_fkey" FOREIGN KEY ("purchaseOrderItemId") REFERENCES "ProjectPurchaseOrderItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ProjectSupplierReturn_purchaseOrderId_fkey') THEN ALTER TABLE "ProjectSupplierReturn" ADD CONSTRAINT "ProjectSupplierReturn_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "ProjectPurchaseOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ProjectSupplierReturnItem_supplierReturnId_fkey') THEN ALTER TABLE "ProjectSupplierReturnItem" ADD CONSTRAINT "ProjectSupplierReturnItem_supplierReturnId_fkey" FOREIGN KEY ("supplierReturnId") REFERENCES "ProjectSupplierReturn"("id") ON DELETE CASCADE ON UPDATE CASCADE; END IF; END $$;

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='ProjectSupplierReturnItem_purchaseOrderItemId_fkey') THEN ALTER TABLE "ProjectSupplierReturnItem" ADD CONSTRAINT "ProjectSupplierReturnItem_purchaseOrderItemId_fkey" FOREIGN KEY ("purchaseOrderItemId") REFERENCES "ProjectPurchaseOrderItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE; END IF; END $$;