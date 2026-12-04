CREATE TABLE "CustomerTrackingAttempt" (
  "id" TEXT NOT NULL,
  "keyHash" TEXT NOT NULL,
  "windowStartedAt" TIMESTAMP(3) NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "blockedUntil" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CustomerTrackingAttempt_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CustomerTrackingAttempt_keyHash_key"
  ON "CustomerTrackingAttempt"("keyHash");
CREATE INDEX "CustomerTrackingAttempt_blockedUntil_idx"
  ON "CustomerTrackingAttempt"("blockedUntil");
CREATE INDEX "CustomerTrackingAttempt_updatedAt_idx"
  ON "CustomerTrackingAttempt"("updatedAt");
