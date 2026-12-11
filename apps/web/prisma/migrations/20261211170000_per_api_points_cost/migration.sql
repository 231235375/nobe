ALTER TABLE "site_setting"
ADD COLUMN "briaPointsCost" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN "nanoPointsCost" INTEGER NOT NULL DEFAULT 1;

UPDATE "site_setting"
SET "briaPointsCost" = "pointsPerImage";
