CREATE TABLE public."ProjectMilestone" (
  "id" TEXT PRIMARY KEY,
  "serviceRequestId" TEXT NOT NULL REFERENCES public."ServiceRequest"("id") ON DELETE CASCADE,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "status" TEXT NOT NULL DEFAULT 'PLANNED'
    CHECK ("status" IN ('PLANNED','IN_PROGRESS','COMPLETED','ON_HOLD','CANCELLED')),
  "plannedStartAt" TIMESTAMP(3),
  "plannedEndAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK ("plannedEndAt" IS NULL OR "plannedStartAt" IS NULL OR "plannedEndAt" >= "plannedStartAt")
);
CREATE INDEX "ProjectMilestone_serviceRequestId_sortOrder_plannedStartAt_idx"
  ON public."ProjectMilestone"("serviceRequestId","sortOrder","plannedStartAt");
CREATE INDEX "ProjectMilestone_serviceRequestId_status_idx"
  ON public."ProjectMilestone"("serviceRequestId","status");
