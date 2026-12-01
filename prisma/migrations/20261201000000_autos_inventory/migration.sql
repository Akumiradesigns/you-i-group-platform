-- Additive Autos inventory and operations tables.
-- This migration is deliberately isolated from Creation and Sweep Feet data.
-- All tables are tenant-scoped to the existing companies table.

CREATE TABLE IF NOT EXISTS public.autos_vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  make text NOT NULL,
  model text NOT NULL,
  model_year integer NOT NULL CHECK (model_year BETWEEN 1900 AND 2100),
  trim text,
  vehicle_type text NOT NULL DEFAULT 'Car',
  mileage_km integer CHECK (mileage_km IS NULL OR mileage_km >= 0),
  condition text NOT NULL DEFAULT 'foreign_used'
    CHECK (condition IN ('brand_new', 'foreign_used', 'nigerian_used')),
  price_ngn numeric NOT NULL DEFAULT 0 CHECK (price_ngn >= 0),
  description text NOT NULL DEFAULT '',
  transmission text,
  fuel_type text,
  exterior_color text,
  availability text NOT NULL DEFAULT 'available'
    CHECK (availability IN ('available', 'reserved', 'sold')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  purchase_cost_ngn numeric NOT NULL DEFAULT 0,
  sold_price_ngn numeric,
  sale_date timestamptz,
  stock_received_at timestamptz,
  stock_reference text
);
CREATE INDEX IF NOT EXISTS idx_autos_vehicles_company_status
  ON public.autos_vehicles(company_id, availability, is_active);
CREATE INDEX IF NOT EXISTS idx_autos_vehicles_make_model
  ON public.autos_vehicles(make, model, model_year);

CREATE TABLE IF NOT EXISTS public.autos_vehicle_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid NOT NULL REFERENCES public.autos_vehicles(id) ON DELETE CASCADE,
  url text NOT NULL,
  alt_text text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  media_type text NOT NULL DEFAULT 'image'
);
CREATE INDEX IF NOT EXISTS idx_autos_vehicle_images_vehicle_order
  ON public.autos_vehicle_images(vehicle_id, sort_order);

CREATE TABLE IF NOT EXISTS public.autos_customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text NOT NULL,
  email text,
  address text,
  customer_type text NOT NULL DEFAULT 'individual'
    CHECK (customer_type IN ('individual', 'company')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS autos_customers_company_phone_idx
  ON public.autos_customers(company_id, phone);
CREATE INDEX IF NOT EXISTS autos_customers_company_name_idx
  ON public.autos_customers(company_id, full_name);

CREATE TABLE IF NOT EXISTS public.autos_sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  vehicle_id uuid NOT NULL REFERENCES public.autos_vehicles(id) ON DELETE RESTRICT,
  customer_id uuid NOT NULL REFERENCES public.autos_customers(id) ON DELETE RESTRICT,
  sale_price_ngn numeric NOT NULL CHECK (sale_price_ngn > 0),
  deposit_ngn numeric NOT NULL DEFAULT 0 CHECK (deposit_ngn >= 0),
  sale_date timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'completed', 'cancelled')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS autos_sales_company_date_idx
  ON public.autos_sales(company_id, sale_date DESC);
CREATE INDEX IF NOT EXISTS autos_sales_vehicle_idx
  ON public.autos_sales(vehicle_id);

CREATE TABLE IF NOT EXISTS public.autos_sale_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  sale_id uuid NOT NULL REFERENCES public.autos_sales(id) ON DELETE CASCADE,
  amount_ngn numeric NOT NULL CHECK (amount_ngn > 0),
  payment_date timestamptz NOT NULL DEFAULT now(),
  payment_method text,
  reference text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS autos_sale_payments_sale_idx
  ON public.autos_sale_payments(sale_id, payment_date);

CREATE TABLE IF NOT EXISTS public.autos_vehicle_costs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  vehicle_id uuid NOT NULL REFERENCES public.autos_vehicles(id) ON DELETE CASCADE,
  cost_type text NOT NULL DEFAULT 'other'
    CHECK (cost_type IN ('purchase', 'clearing', 'transport', 'repairs', 'inspection', 'documentation', 'commission', 'other')),
  supplier text,
  description text NOT NULL,
  amount_ngn numeric NOT NULL CHECK (amount_ngn > 0),
  cost_date timestamptz NOT NULL DEFAULT now(),
  reference text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS autos_vehicle_costs_vehicle_idx
  ON public.autos_vehicle_costs(vehicle_id, cost_date DESC);

CREATE TABLE IF NOT EXISTS public.autos_finance_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  vehicle_id uuid REFERENCES public.autos_vehicles(id) ON DELETE SET NULL,
  entry_type text NOT NULL CHECK (entry_type IN ('INCOME', 'EXPENSE')),
  category text NOT NULL DEFAULT 'General',
  counterparty text,
  description text NOT NULL,
  amount_ngn numeric NOT NULL CHECK (amount_ngn > 0),
  entry_date timestamptz NOT NULL DEFAULT now(),
  payment_method text,
  reference text,
  source text NOT NULL DEFAULT 'MANUAL'
    CHECK (source IN ('MANUAL', 'VEHICLE_SALE')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS autos_finance_company_date_idx
  ON public.autos_finance_entries(company_id, entry_date DESC);
CREATE INDEX IF NOT EXISTS autos_finance_vehicle_idx
  ON public.autos_finance_entries(vehicle_id);

CREATE TABLE IF NOT EXISTS public.autos_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  vehicle_id uuid REFERENCES public.autos_vehicles(id) ON DELETE SET NULL,
  customer_id uuid REFERENCES public.autos_customers(id) ON DELETE SET NULL,
  document_type text NOT NULL DEFAULT 'other',
  file_name text NOT NULL,
  public_url text NOT NULL,
  storage_key text NOT NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS autos_documents_company_created_idx
  ON public.autos_documents(company_id, created_at DESC);
