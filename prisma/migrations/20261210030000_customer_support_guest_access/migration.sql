ALTER TABLE "Conversation" ADD COLUMN IF NOT EXISTS "guestAccessTokenHash" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "Conversation_guestAccessTokenHash_key" ON "Conversation"("guestAccessTokenHash");