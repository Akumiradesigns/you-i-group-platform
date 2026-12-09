-- Customer email addresses for service and Autos sales notifications.
ALTER TABLE public."ServiceRequest" ADD COLUMN IF NOT EXISTS "customerEmail" TEXT;
ALTER TABLE public."AutosCustomer" ADD COLUMN IF NOT EXISTS "email" TEXT;
CREATE INDEX IF NOT EXISTS "AutosCustomer_email_idx" ON public."AutosCustomer" ("email");
