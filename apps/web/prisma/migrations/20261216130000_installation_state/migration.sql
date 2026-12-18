ALTER TABLE "site_setting" ADD COLUMN "installedAt" TIMESTAMP(3);

-- Existing installations with registered users are already configured.
UPDATE "site_setting"
SET "installedAt" = CURRENT_TIMESTAMP
WHERE id = 'global'
  AND EXISTS (SELECT 1 FROM "user");
