CREATE TABLE public."BusinessAttachment" (
  "id" TEXT PRIMARY KEY,
  "businessId" TEXT NOT NULL REFERENCES public."Business"("id") ON DELETE CASCADE,
  "uploadedByEmail" TEXT NOT NULL,
  "fileName" TEXT NOT NULL,
  "contentType" TEXT NOT NULL,
  "sizeBytes" BIGINT NOT NULL CHECK ("sizeBytes" > 0),
  "storageKey" TEXT NOT NULL UNIQUE,
  "category" TEXT NOT NULL,
  "relatedEntityType" TEXT,
  "relatedEntityId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "BusinessAttachment_businessId_category_createdAt_idx"
  ON public."BusinessAttachment"("businessId","category","createdAt");
CREATE INDEX "BusinessAttachment_businessId_relatedEntityType_relatedEntityId_idx"
  ON public."BusinessAttachment"("businessId","relatedEntityType","relatedEntityId");
