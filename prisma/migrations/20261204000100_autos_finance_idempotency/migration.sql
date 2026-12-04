-- Prevent duplicate automatic Autos ledger postings for the same business event.
CREATE UNIQUE INDEX IF NOT EXISTS "FinanceEntry_autos_source_unique"
ON public."FinanceEntry" ("businessId","entryType","relatedEntityType","relatedEntityId")
WHERE "relatedEntityType" IN ('AutosSale','AutosSalePayment','AutosVehicleCost','AutosVehiclePurchase');