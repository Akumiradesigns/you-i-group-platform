ALTER TABLE "Order" ADD COLUMN "paymentMethod" TEXT;

CREATE TABLE "BusinessPaymentSettings" (
  "id" TEXT NOT NULL,
  "businessId" TEXT NOT NULL,
  "bankTransferEnabled" BOOLEAN NOT NULL DEFAULT false,
  "bankName" TEXT,
  "bankAccountName" TEXT,
  "bankAccountNumber" TEXT,
  "flutterwaveEnabled" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BusinessPaymentSettings_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BusinessPaymentSettings_businessId_key"
ON "BusinessPaymentSettings"("businessId");

ALTER TABLE "BusinessPaymentSettings"
ADD CONSTRAINT "BusinessPaymentSettings_businessId_fkey"
FOREIGN KEY ("businessId") REFERENCES "Business"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
