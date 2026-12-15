ALTER TABLE "site_setting"
ADD COLUMN "nanoHybridCleanupEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "nanoHybridCleanupPointsCost" INTEGER NOT NULL DEFAULT 1;
