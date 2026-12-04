-- Automatically reconcile Autos sales, customer receipts and vehicle costs
-- into the shared finance ledger. Source identifiers make every posting idempotent.

CREATE OR REPLACE FUNCTION public.sync_autos_sale_to_finance()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  target_business_id text;
  finance_id text;
BEGIN
  IF NEW.status <> 'completed' THEN
    RETURN NEW;
  END IF;

  SELECT id INTO target_business_id
  FROM public."Business"
  WHERE slug = 'autos' AND "isActive" = true
  LIMIT 1;

  IF target_business_id IS NULL THEN
    RAISE EXCEPTION 'Autos business workspace is not provisioned in the shared database';
  END IF;

  INSERT INTO public."FinanceEntry"
    ("id","businessId","entryType","amountKobo","currency","description",
     "customerName","customerPhone","reference","status","occurredAt",
     "relatedEntityType","relatedEntityId")
  SELECT
    'fin_' || gen_random_uuid()::text,
    target_business_id,
    'REVENUE_RECOGNIZED',
    (NEW.sale_price_ngn * 100)::bigint,
    'NGN',
    'Vehicle sale: ' || v.make || ' ' || v.model || ' (' || v.model_year || ')',
    cu.full_name,
    cu.phone,
    'AUTOS-SALE-' || NEW.id,
    'RECORDED',
    COALESCE(NEW.sale_date, now()),
    'AutosSale',
    NEW.id
  FROM public.autos_vehicles v
  JOIN public.autos_customers cu
    ON cu.id = NEW.customer_id AND cu.company_id = NEW.company_id
  WHERE v.id = NEW.vehicle_id AND v.company_id = NEW.company_id
  ON CONFLICT DO NOTHING
  RETURNING "id" INTO finance_id;

  IF finance_id IS NOT NULL THEN
    INSERT INTO public."AuditLog"
      ("id","businessId","userId","action","entityType","entityId","metadata")
    VALUES
      (gen_random_uuid()::text,target_business_id,NULL,
       'AUTOS_SALE_REVENUE_POSTED','FinanceEntry',finance_id,
       jsonb_build_object('source','AutosSale','saleId',NEW.id));
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS autos_sale_finance_insert ON public.autos_sales;
CREATE TRIGGER autos_sale_finance_insert
AFTER INSERT ON public.autos_sales
FOR EACH ROW
EXECUTE FUNCTION public.sync_autos_sale_to_finance();

DROP TRIGGER IF EXISTS autos_sale_finance_update ON public.autos_sales;
CREATE TRIGGER autos_sale_finance_update
AFTER UPDATE OF status ON public.autos_sales
FOR EACH ROW
WHEN (OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'completed')
EXECUTE FUNCTION public.sync_autos_sale_to_finance();


CREATE OR REPLACE FUNCTION public.sync_autos_payment_to_finance()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  target_business_id text;
  finance_id text;
BEGIN
  IF NEW.amount_ngn <= 0 THEN
    RETURN NEW;
  END IF;

  SELECT id INTO target_business_id
  FROM public."Business"
  WHERE slug = 'autos' AND "isActive" = true
  LIMIT 1;

  IF target_business_id IS NULL THEN
    RAISE EXCEPTION 'Autos business workspace is not provisioned in the shared database';
  END IF;

  INSERT INTO public."FinanceEntry"
    ("id","businessId","entryType","amountKobo","currency","description",
     "customerName","customerPhone","reference","paymentMethod","status",
     "occurredAt","relatedEntityType","relatedEntityId")
  SELECT
    'fin_' || gen_random_uuid()::text,
    target_business_id,
    'CASH_RECEIPT',
    (NEW.amount_ngn * 100)::bigint,
    'NGN',
    'Vehicle sale payment: ' || v.make || ' ' || v.model,
    cu.full_name,
    cu.phone,
    COALESCE(NEW.reference,'AUTOS-PAYMENT-' || NEW.id),
    NEW.payment_method,
    'RECORDED',
    COALESCE(NEW.created_at,now()),
    'AutosSalePayment',
    NEW.id
  FROM public.autos_sales s
  JOIN public.autos_vehicles v
    ON v.id = s.vehicle_id AND v.company_id = s.company_id
  JOIN public.autos_customers cu
    ON cu.id = s.customer_id AND cu.company_id = s.company_id
  WHERE s.id = NEW.sale_id AND s.company_id = NEW.company_id
  ON CONFLICT DO NOTHING
  RETURNING "id" INTO finance_id;

  IF finance_id IS NOT NULL THEN
    INSERT INTO public."AuditLog"
      ("id","businessId","userId","action","entityType","entityId","metadata")
    VALUES
      (gen_random_uuid()::text,target_business_id,NULL,
       'AUTOS_SALE_PAYMENT_POSTED','FinanceEntry',finance_id,
       jsonb_build_object('source','AutosSalePayment','paymentId',NEW.id,'saleId',NEW.sale_id));
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS autos_payment_finance_insert ON public.autos_sale_payments;
CREATE TRIGGER autos_payment_finance_insert
AFTER INSERT ON public.autos_sale_payments
FOR EACH ROW
EXECUTE FUNCTION public.sync_autos_payment_to_finance();


CREATE OR REPLACE FUNCTION public.sync_autos_vehicle_cost_to_finance()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  target_business_id text;
  finance_id text;
BEGIN
  SELECT id INTO target_business_id
  FROM public."Business"
  WHERE slug = 'autos' AND "isActive" = true
  LIMIT 1;

  IF target_business_id IS NULL THEN
    RAISE EXCEPTION 'Autos business workspace is not provisioned in the shared database';
  END IF;

  INSERT INTO public."FinanceEntry"
    ("id","businessId","entryType","amountKobo","currency","description",
     "supplierName","reference","status","occurredAt",
     "relatedEntityType","relatedEntityId","notes")
  SELECT
    'fin_' || gen_random_uuid()::text,
    target_business_id,
    'DIRECT_COST',
    (NEW.amount_ngn * 100)::bigint,
    'NGN',
    'Autos vehicle cost: ' || v.make || ' ' || v.model || ' — ' || NEW.description,
    NEW.supplier,
    COALESCE(NEW.reference,'AUTOS-COST-' || NEW.id),
    'RECORDED',
    COALESCE(NEW.cost_date,now()),
    'AutosVehicleCost',
    NEW.id,
    jsonb_build_object('costType',NEW.cost_type,'vehicleId',NEW.vehicle_id)::text
  FROM public.autos_vehicles v
  WHERE v.id = NEW.vehicle_id AND v.company_id = NEW.company_id
  ON CONFLICT DO NOTHING
  RETURNING "id" INTO finance_id;

  IF finance_id IS NOT NULL THEN
    INSERT INTO public."AuditLog"
      ("id","businessId","userId","action","entityType","entityId","metadata")
    VALUES
      (gen_random_uuid()::text,target_business_id,NULL,
       'AUTOS_VEHICLE_COST_POSTED','FinanceEntry',finance_id,
       jsonb_build_object('source','AutosVehicleCost','costId',NEW.id));
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS autos_vehicle_cost_finance_insert ON public.autos_vehicle_costs;
CREATE TRIGGER autos_vehicle_cost_finance_insert
AFTER INSERT ON public.autos_vehicle_costs
FOR EACH ROW
EXECUTE FUNCTION public.sync_autos_vehicle_cost_to_finance();
