-- Add customer address for new service requests. Existing rows remain valid and are not rewritten.
ALTER TABLE public."ServiceRequest"
  ADD COLUMN IF NOT EXISTS "customerAddress" TEXT NOT NULL DEFAULT '';

ALTER TABLE public."ServiceRequest"
  ALTER COLUMN "customerAddress" DROP DEFAULT;
