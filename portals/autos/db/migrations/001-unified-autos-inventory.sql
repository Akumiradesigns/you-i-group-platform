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

-- Compatibility objects for the existing Autos portal while its supporting modules are moved to the commerce schema.
CREATE OR REPLACE VIEW public.companies AS
SELECT id, CASE WHEN slug='autos' THEN 'you-and-i-autos' ELSE slug END AS slug,
       name, "isActive" AS is_active
FROM public."Business";

CREATE TABLE IF NOT EXISTS public.enquiries (
  id TEXT PRIMARY KEY,
  company_id TEXT NOT NULL REFERENCES public."Business"(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  enquiry_type TEXT NOT NULL DEFAULT 'vehicle',
  details TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  budget NUMERIC(16,2),
  status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS enquiries_company_type_created_idx
  ON public.enquiries(company_id, enquiry_type, created_at DESC);
