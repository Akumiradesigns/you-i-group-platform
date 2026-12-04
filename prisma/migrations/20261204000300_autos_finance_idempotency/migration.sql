-- Enforce one Group finance event per Autos source record.
-- Partial scope avoids changing uniqueness rules for other business workflows.
CREATE UNIQUE INDEX "FinanceEntry_autos_source_unique"
ON public."FinanceEntry" ("businessId","entryType","relatedEntityType","relatedEntityId")
WHERE "relatedEntityType" IN ('AutosSale','AutosSalePayment','AutosVehicleCost')
  AND "relatedEntityId" IS NOT NULL;
