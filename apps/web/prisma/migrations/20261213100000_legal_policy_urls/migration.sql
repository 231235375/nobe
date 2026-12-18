ALTER TABLE "site_setting"
  ADD COLUMN "termsOfServiceUrl" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "privacyPolicyUrl" TEXT NOT NULL DEFAULT '';
