ALTER TABLE "site_setting" ADD COLUMN "nano1KPointsCost" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "site_setting" ADD COLUMN "nano2KPointsCost" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "site_setting" ADD COLUMN "nano4KPointsCost" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "site_setting" ADD COLUMN "nano8KPointsCost" INTEGER NOT NULL DEFAULT 1;

UPDATE "site_setting"
SET "nano1KPointsCost" = "nanoPointsCost",
    "nano2KPointsCost" = "nanoPointsCost",
    "nano4KPointsCost" = "nanoPointsCost",
    "nano8KPointsCost" = "nanoPointsCost";
