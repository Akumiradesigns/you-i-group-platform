-- Durable per-business notification outbox. No messages are sent by this migration.
CREATE TABLE IF NOT EXISTS public."BusinessNotification" (
  "id" TEXT PRIMARY KEY,
  "businessId" TEXT NOT NULL REFERENCES public."Business"("id") ON DELETE CASCADE,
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
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "BusinessNotification_businessId_status_createdAt_idx"
  ON public."BusinessNotification"("businessId", "status", "createdAt");
CREATE INDEX IF NOT EXISTS "BusinessNotification_status_nextAttemptAt_idx"
  ON public."BusinessNotification"("status", "nextAttemptAt");
