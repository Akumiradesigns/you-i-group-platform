ALTER TABLE public."BusinessAttachment"
ADD COLUMN IF NOT EXISTS "isPublic" BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS "BusinessAttachment_public_service_media_idx"
ON public."BusinessAttachment" ("businessId", "relatedEntityType", "relatedEntityId", "isPublic", "createdAt");
