ALTER TABLE "site_setting" ADD COLUMN "bananaApiKeyEncrypted" TEXT;
ALTER TABLE "site_setting" ADD COLUMN "nanoProvider" TEXT NOT NULL DEFAULT 'grsai';
ALTER TABLE "nano_processing_task" ADD COLUMN "provider" TEXT NOT NULL DEFAULT 'grsai';
