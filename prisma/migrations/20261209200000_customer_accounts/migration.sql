CREATE TABLE "CustomerAccount" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CustomerAccount_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "CustomerAccount_email_key" ON "CustomerAccount"("email");
CREATE INDEX "CustomerAccount_phone_idx" ON "CustomerAccount"("phone");
ALTER TABLE "Customer" ADD COLUMN "accountId" TEXT;
CREATE UNIQUE INDEX "Customer_accountId_key" ON "Customer"("accountId");
ALTER TABLE "Customer" ADD CONSTRAINT "Customer_accountId_fkey"
  FOREIGN KEY ("accountId") REFERENCES "CustomerAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;
