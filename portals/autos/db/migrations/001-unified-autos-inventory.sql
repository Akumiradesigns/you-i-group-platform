-- You & I Autos unified inventory migration (apply only to autos-integration-test first)
ALTER TABLE public."Vehicle"
  ADD COLUMN IF NOT EXISTS "purchaseCostKobo" BIGINT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "soldPriceKobo" BIGINT,
  ADD COLUMN IF NOT EXISTS "saleDate" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "isPublished" BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS "isFeatured" BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public."VehicleImage"
  ADD COLUMN IF NOT EXISTS "mediaType" TEXT NOT NULL DEFAULT 'image';

CREATE INDEX IF NOT EXISTS "Vehicle_businessId_isPublished_isActive_availability_idx"
  ON public."Vehicle" ("businessId", "isPublished", "isActive", "availability");

CREATE INDEX IF NOT EXISTS "Vehicle_businessId_isFeatured_idx"
  ON public."Vehicle" ("businessId", "isFeatured");
