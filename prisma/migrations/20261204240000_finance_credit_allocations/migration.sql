-- Explicit invoice-to-repayment allocation. Existing ledger rows remain untouched.
CREATE TABLE IF NOT EXISTS public."FinanceCreditAllocation" (
  "id" TEXT PRIMARY KEY,
  "businessId" TEXT NOT NULL REFERENCES public."Business"("id") ON DELETE CASCADE,
  "creditEntryId" TEXT NOT NULL REFERENCES public."FinanceEntry"("id") ON DELETE CASCADE,
  "repaymentEntryId" TEXT NOT NULL REFERENCES public."FinanceEntry"("id") ON DELETE CASCADE,
  "amountKobo" BIGINT NOT NULL CHECK ("amountKobo" > 0),
  "createdByEmail" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FinanceCreditAllocation_distinct_entries_check" CHECK ("creditEntryId" <> "repaymentEntryId")
);
CREATE INDEX IF NOT EXISTS "FinanceCreditAllocation_business_credit_created_idx"
  ON public."FinanceCreditAllocation"("businessId","creditEntryId","createdAt");
CREATE INDEX IF NOT EXISTS "FinanceCreditAllocation_business_repayment_created_idx"
  ON public."FinanceCreditAllocation"("businessId","repaymentEntryId","createdAt");

-- Row locks serialize allocations against both the invoice and the repayment.
-- Each allocation and its audit event commit together, and neither side can be over-allocated.
CREATE OR REPLACE FUNCTION public.allocate_finance_credit(
  p_id TEXT, p_business_id TEXT, p_credit_entry_id TEXT, p_repayment_entry_id TEXT,
  p_amount_kobo BIGINT, p_created_by_email TEXT
) RETURNS TABLE("allocationId" TEXT, "amountKobo" TEXT)
LANGUAGE plpgsql
AS $$
DECLARE
  v_credit public."FinanceEntry"%ROWTYPE;
  v_repayment public."FinanceEntry"%ROWTYPE;
  v_credit_allocated BIGINT;
  v_repayment_allocated BIGINT;
BEGIN
  IF p_amount_kobo IS NULL OR p_amount_kobo <= 0 THEN
    RAISE EXCEPTION 'Allocation amount must be greater than zero';
  END IF;
  SELECT * INTO v_credit FROM public."FinanceEntry"
    WHERE "id"=p_credit_entry_id AND "businessId"=p_business_id FOR UPDATE;
  IF NOT FOUND OR v_credit."entryType" <> 'CREDIT_ISSUED' THEN
    RAISE EXCEPTION 'Choose a valid credit invoice in this business';
  END IF;
  SELECT * INTO v_repayment FROM public."FinanceEntry"
    WHERE "id"=p_repayment_entry_id AND "businessId"=p_business_id FOR UPDATE;
  IF NOT FOUND OR v_repayment."entryType" <> 'CREDIT_REPAYMENT' THEN
    RAISE EXCEPTION 'Choose a valid repayment in this business';
  END IF;
  IF v_credit."currency" <> v_repayment."currency" THEN
    RAISE EXCEPTION 'Credit and repayment currencies must match';
  END IF;
  SELECT COALESCE(SUM("amountKobo"),0) INTO v_credit_allocated
    FROM public."FinanceCreditAllocation" WHERE "creditEntryId"=p_credit_entry_id;
  SELECT COALESCE(SUM("amountKobo"),0) INTO v_repayment_allocated
    FROM public."FinanceCreditAllocation" WHERE "repaymentEntryId"=p_repayment_entry_id;
  IF v_credit_allocated + p_amount_kobo > v_credit."amountKobo" THEN
    RAISE EXCEPTION 'Allocation exceeds the outstanding balance on this credit invoice';
  END IF;
  IF v_repayment_allocated + p_amount_kobo > v_repayment."amountKobo" THEN
    RAISE EXCEPTION 'Allocation exceeds the unallocated amount of this repayment';
  END IF;
  INSERT INTO public."FinanceCreditAllocation"
    ("id","businessId","creditEntryId","repaymentEntryId","amountKobo","createdByEmail")
  VALUES (p_id,p_business_id,p_credit_entry_id,p_repayment_entry_id,p_amount_kobo,p_created_by_email);
  INSERT INTO public."AuditLog"
    ("id","businessId","userId","action","entityType","entityId","metadata","createdAt")
  VALUES (
    'audit_' || p_id,p_business_id,NULL,'FINANCE_CREDIT_ALLOCATED','FinanceCreditAllocation',p_id,
    jsonb_build_object('creditEntryId',p_credit_entry_id,'repaymentEntryId',p_repayment_entry_id,
      'amountKobo',p_amount_kobo::text,'createdBy',p_created_by_email),NOW()
  );
  RETURN QUERY SELECT p_id,p_amount_kobo::text;
END;
$$;
