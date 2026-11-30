CREATE TABLE IF NOT EXISTS public."ManagementTalent" (
  "id" TEXT PRIMARY KEY,
  "businessId" TEXT NOT NULL REFERENCES public."Business"("id") ON DELETE CASCADE,
  "displayName" TEXT NOT NULL,
  "legalName" TEXT,
  "talentCategory" TEXT NOT NULL DEFAULT 'Creator',
  "email" TEXT,
  "phone" TEXT,
  "instagram" TEXT,
  "tiktok" TEXT,
  "facebook" TEXT,
  "snapchat" TEXT,
  "representationType" TEXT NOT NULL DEFAULT 'Exclusive',
  "status" TEXT NOT NULL DEFAULT 'Active',
  "startDate" TIMESTAMP(3),
  "endDate" TIMESTAMP(3),
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "ManagementTalent_businessId_status_idx"
  ON public."ManagementTalent"("businessId", "status");
CREATE INDEX IF NOT EXISTS "ManagementTalent_businessId_displayName_idx"
  ON public."ManagementTalent"("businessId", "displayName");
