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

-- Autos operational records remain in the shared commerce database and link to the canonical Vehicle rows.
CREATE TABLE IF NOT EXISTS public.autos_customers (
 id TEXT PRIMARY KEY, company_id TEXT NOT NULL REFERENCES public."Business"(id) ON DELETE CASCADE,
 full_name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT, address TEXT, customer_type TEXT NOT NULL DEFAULT 'individual',
 notes TEXT, created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS public.autos_sales (
 id TEXT PRIMARY KEY, company_id TEXT NOT NULL REFERENCES public."Business"(id) ON DELETE CASCADE,
 vehicle_id TEXT NOT NULL REFERENCES public."Vehicle"(id), customer_id TEXT NOT NULL REFERENCES public.autos_customers(id),
 sale_price_ngn NUMERIC(16,2) NOT NULL, deposit_ngn NUMERIC(16,2) NOT NULL DEFAULT 0,
 sale_date TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, status TEXT NOT NULL DEFAULT 'pending', notes TEXT,
 updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS public.autos_sale_payments (
 id TEXT PRIMARY KEY, company_id TEXT NOT NULL REFERENCES public."Business"(id) ON DELETE CASCADE,
 sale_id TEXT NOT NULL REFERENCES public.autos_sales(id) ON DELETE CASCADE, amount_ngn NUMERIC(16,2) NOT NULL,
 payment_date TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, payment_method TEXT, reference TEXT, notes TEXT
);
CREATE TABLE IF NOT EXISTS public.autos_vehicle_costs (
 id TEXT PRIMARY KEY, company_id TEXT NOT NULL REFERENCES public."Business"(id) ON DELETE CASCADE,
 vehicle_id TEXT NOT NULL REFERENCES public."Vehicle"(id), cost_type TEXT NOT NULL DEFAULT 'other',
 supplier TEXT, description TEXT NOT NULL, amount_ngn NUMERIC(16,2) NOT NULL, cost_date TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, reference TEXT
);
CREATE TABLE IF NOT EXISTS public.autos_finance_entries (
 id TEXT PRIMARY KEY, company_id TEXT NOT NULL REFERENCES public."Business"(id) ON DELETE CASCADE,
 vehicle_id TEXT REFERENCES public."Vehicle"(id), entry_type TEXT NOT NULL, category TEXT NOT NULL DEFAULT 'General',
 counterparty TEXT, description TEXT NOT NULL, amount_ngn NUMERIC(16,2) NOT NULL, entry_date TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 payment_method TEXT, reference TEXT, source TEXT
);
CREATE TABLE IF NOT EXISTS public.autos_documents (
 id TEXT PRIMARY KEY, company_id TEXT NOT NULL REFERENCES public."Business"(id) ON DELETE CASCADE,
 vehicle_id TEXT REFERENCES public."Vehicle"(id), customer_id TEXT REFERENCES public.autos_customers(id),
 document_type TEXT NOT NULL DEFAULT 'other', file_name TEXT NOT NULL, public_url TEXT NOT NULL, storage_key TEXT NOT NULL, notes TEXT,
 created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS public.activity_log (
 id TEXT PRIMARY KEY, company_id TEXT NOT NULL REFERENCES public."Business"(id) ON DELETE CASCADE,
 action TEXT NOT NULL, entity_type TEXT NOT NULL, entity_id TEXT NOT NULL, metadata JSONB,
 created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS autos_sales_company_date_idx ON public.autos_sales(company_id,sale_date DESC);
CREATE INDEX IF NOT EXISTS autos_costs_company_date_idx ON public.autos_vehicle_costs(company_id,cost_date DESC);
CREATE INDEX IF NOT EXISTS autos_finance_company_date_idx ON public.autos_finance_entries(company_id,entry_date DESC);
CREATE INDEX IF NOT EXISTS autos_documents_company_date_idx ON public.autos_documents(company_id,created_at DESC);
CREATE INDEX IF NOT EXISTS autos_activity_company_date_idx ON public.activity_log(company_id,created_at DESC);
