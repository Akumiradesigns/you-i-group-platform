CREATE TABLE "AbandonedCheckout" (
  "id" TEXT NOT NULL,
  "businessSlug" TEXT NOT NULL,
  "businessName" TEXT NOT NULL,
  "customerName" TEXT NOT NULL,
  "customerEmail" TEXT NOT NULL,
  "customerPhone" TEXT NOT NULL,
  "deliveryAddress" TEXT NOT NULL,
  "reminderAttemptedAt" TIMESTAMP(3),
  "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AbandonedCheckout_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AbandonedCheckout_businessSlug_customerEmail_key"
ON "AbandonedCheckout"("businessSlug", "customerEmail");

CREATE INDEX "AbandonedCheckout_reminderAttemptedAt_lastActivityAt_idx"
ON "AbandonedCheckout"("reminderAttemptedAt", "lastActivityAt");
