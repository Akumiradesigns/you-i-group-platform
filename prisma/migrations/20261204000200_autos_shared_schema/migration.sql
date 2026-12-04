ALTER TABLE public."Vehicle"
  ADD COLUMN "purchaseCostKobo" BIGINT NOT NULL DEFAULT 0,
  ADD COLUMN "soldPriceKobo" BIGINT,
  ADD COLUMN "saleDate" TIMESTAMP(3);

CREATE TABLE public."AutosCustomer" (
  "id" TEXT NOT NULL,
  "businessId" TEXT NOT NULL,
  "fullName" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "address" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AutosCustomer_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AutosCustomer_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES public."Business"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "AutosCustomer_businessId_phone_idx" ON public."AutosCustomer"("businessId","phone");
CREATE INDEX "AutosCustomer_businessId_fullName_idx" ON public."AutosCustomer"("businessId","fullName");

CREATE TABLE public."AutosSale" (
  "id" TEXT NOT NULL,
  "businessId" TEXT NOT NULL,
  "vehicleId" TEXT NOT NULL,
  "customerId" TEXT NOT NULL,
  "salePriceKobo" BIGINT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "notes" TEXT,
  "saleDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AutosSale_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AutosSale_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES public."Business"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "AutosSale_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES public."Vehicle"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "AutosSale_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES public."AutosCustomer"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "AutosSale_salePriceKobo_check" CHECK ("salePriceKobo" > 0),
  CONSTRAINT "AutosSale_status_check" CHECK ("status" IN ('PENDING','COMPLETED','CANCELLED'))
);
CREATE INDEX "AutosSale_businessId_status_saleDate_idx" ON public."AutosSale"("businessId","status","saleDate");
CREATE INDEX "AutosSale_vehicleId_status_idx" ON public."AutosSale"("vehicleId","status");
CREATE INDEX "AutosSale_customerId_saleDate_idx" ON public."AutosSale"("customerId","saleDate");

CREATE TABLE public."AutosSalePayment" (
  "id" TEXT NOT NULL,
  "businessId" TEXT NOT NULL,
  "saleId" TEXT NOT NULL,
  "amountKobo" BIGINT NOT NULL,
  "paymentMethod" TEXT,
  "reference" TEXT,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AutosSalePayment_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AutosSalePayment_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES public."Business"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "AutosSalePayment_saleId_fkey" FOREIGN KEY ("saleId") REFERENCES public."AutosSale"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "AutosSalePayment_amountKobo_check" CHECK ("amountKobo" > 0)
);
CREATE INDEX "AutosSalePayment_businessId_createdAt_idx" ON public."AutosSalePayment"("businessId","createdAt");
CREATE INDEX "AutosSalePayment_saleId_createdAt_idx" ON public."AutosSalePayment"("saleId","createdAt");

CREATE TABLE public."AutosVehicleCost" (
  "id" TEXT NOT NULL,
  "businessId" TEXT NOT NULL,
  "vehicleId" TEXT NOT NULL,
  "costType" TEXT NOT NULL,
  "supplier" TEXT,
  "description" TEXT NOT NULL,
  "amountKobo" BIGINT NOT NULL,
  "costDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reference" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AutosVehicleCost_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AutosVehicleCost_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES public."Business"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "AutosVehicleCost_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES public."Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "AutosVehicleCost_amountKobo_check" CHECK ("amountKobo" > 0)
);
CREATE INDEX "AutosVehicleCost_businessId_costDate_idx" ON public."AutosVehicleCost"("businessId","costDate");
CREATE INDEX "AutosVehicleCost_vehicleId_costDate_idx" ON public."AutosVehicleCost"("vehicleId","costDate");