ALTER TABLE "site_setting" ADD COLUMN "translationsJson" TEXT NOT NULL DEFAULT '{}';
ALTER TABLE "announcement" ADD COLUMN "translationsJson" TEXT NOT NULL DEFAULT '{}';
ALTER TABLE "navigation_item" ADD COLUMN "translationsJson" TEXT NOT NULL DEFAULT '{}';
ALTER TABLE "friend_link" ADD COLUMN "translationsJson" TEXT NOT NULL DEFAULT '{}';
