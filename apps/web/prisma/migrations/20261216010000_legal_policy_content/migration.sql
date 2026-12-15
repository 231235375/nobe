ALTER TABLE "site_setting"
  ADD COLUMN "termsOfServiceContent" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "privacyPolicyContent" TEXT NOT NULL DEFAULT '';
