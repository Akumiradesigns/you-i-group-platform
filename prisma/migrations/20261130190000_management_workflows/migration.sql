CREATE TABLE IF NOT EXISTS public."ManagementClient" (
  "id" TEXT PRIMARY KEY,
  "businessId" TEXT NOT NULL REFERENCES public."Business"("id") ON DELETE CASCADE,
  "companyName" TEXT NOT NULL,
  "contactName" TEXT,
  "industry" TEXT,
  "email" TEXT,
  "phone" TEXT,
  "website" TEXT,
  "instagram" TEXT,
  "status" TEXT NOT NULL DEFAULT 'Prospect',
  "address" TEXT,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "ManagementClient_businessId_status_idx" ON public."ManagementClient"("businessId","status");
CREATE INDEX IF NOT EXISTS "ManagementClient_businessId_companyName_idx" ON public."ManagementClient"("businessId","companyName");
CREATE TABLE IF NOT EXISTS public."ManagementBooking" (
  "id" TEXT PRIMARY KEY,
  "businessId" TEXT NOT NULL REFERENCES public."Business"("id") ON DELETE CASCADE,
  "clientId" TEXT REFERENCES public."ManagementClient"("id") ON DELETE SET NULL,
  "talentId" TEXT REFERENCES public."ManagementTalent"("id") ON DELETE SET NULL,
  "campaignName" TEXT NOT NULL,
  "bookingType" TEXT NOT NULL DEFAULT 'Influencer campaign',
  "platform" TEXT,
  "status" TEXT NOT NULL DEFAULT 'Enquiry',
  "startDate" TIMESTAMP(3),
  "endDate" TIMESTAMP(3),
  "feeAmount" NUMERIC(14,2) NOT NULL DEFAULT 0,
  "currency" TEXT NOT NULL DEFAULT 'NGN',
  "deliverables" TEXT,
  "brief" TEXT,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "ManagementBooking_businessId_status_idx" ON public."ManagementBooking"("businessId","status");
CREATE INDEX IF NOT EXISTS "ManagementBooking_businessId_clientId_idx" ON public."ManagementBooking"("businessId","clientId");
CREATE INDEX IF NOT EXISTS "ManagementBooking_businessId_talentId_idx" ON public."ManagementBooking"("businessId","talentId");
CREATE TABLE IF NOT EXISTS public."ManagementContract" (
  "id" TEXT PRIMARY KEY,
  "businessId" TEXT NOT NULL REFERENCES public."Business"("id") ON DELETE CASCADE,
  "clientId" TEXT REFERENCES public."ManagementClient"("id") ON DELETE SET NULL,
  "bookingId" TEXT REFERENCES public."ManagementBooking"("id") ON DELETE SET NULL,
  "contractNumber" TEXT,
  "title" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'Draft',
  "startDate" TIMESTAMP(3),
  "endDate" TIMESTAMP(3),
  "amount" NUMERIC(14,2) NOT NULL DEFAULT 0,
  "currency" TEXT NOT NULL DEFAULT 'NGN',
  "documentUrl" TEXT,
  "terms" TEXT,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "ManagementContract_businessId_status_idx" ON public."ManagementContract"("businessId","status");
CREATE INDEX IF NOT EXISTS "ManagementContract_businessId_bookingId_idx" ON public."ManagementContract"("businessId","bookingId");
CREATE TABLE IF NOT EXISTS public."ManagementPayment" (
  "id" TEXT PRIMARY KEY,
  "businessId" TEXT NOT NULL REFERENCES public."Business"("id") ON DELETE CASCADE,
  "clientId" TEXT REFERENCES public."ManagementClient"("id") ON DELETE SET NULL,
  "bookingId" TEXT REFERENCES public."ManagementBooking"("id") ON DELETE SET NULL,
  "contractId" TEXT REFERENCES public."ManagementContract"("id") ON DELETE SET NULL,
  "description" TEXT NOT NULL,
  "amount" NUMERIC(14,2) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'NGN',
  "status" TEXT NOT NULL DEFAULT 'Pending',
  "dueDate" TIMESTAMP(3),
  "paidAt" TIMESTAMP(3),
  "paymentMethod" TEXT,
  "reference" TEXT,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "ManagementPayment_businessId_status_idx" ON public."ManagementPayment"("businessId","status");
CREATE INDEX IF NOT EXISTS "ManagementPayment_businessId_bookingId_idx" ON public."ManagementPayment"("businessId","bookingId");
