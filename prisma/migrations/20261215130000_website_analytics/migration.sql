CREATE TABLE "WebsiteEvent" (
  "id" TEXT NOT NULL,
  "businessId" TEXT NOT NULL,
  "sessionId" TEXT,
  "eventName" TEXT NOT NULL,
  "path" TEXT NOT NULL,
  "referrer" TEXT,
  "deviceType" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WebsiteEvent_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "WebsiteEvent_businessId_fkey"
    FOREIGN KEY ("businessId") REFERENCES "Business"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "WebsiteEvent_businessId_createdAt_idx"
  ON "WebsiteEvent"("businessId", "createdAt");
CREATE INDEX "WebsiteEvent_businessId_eventName_createdAt_idx"
  ON "WebsiteEvent"("businessId", "eventName", "createdAt");
CREATE INDEX "WebsiteEvent_businessId_path_createdAt_idx"
  ON "WebsiteEvent"("businessId", "path", "createdAt");
CREATE INDEX "WebsiteEvent_sessionId_createdAt_idx"
  ON "WebsiteEvent"("sessionId", "createdAt");
