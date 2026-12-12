ALTER TABLE "site_setting"
  ADD COLUMN "ossEnabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "ossRegion" TEXT,
  ADD COLUMN "ossEndpoint" TEXT,
  ADD COLUMN "ossBucket" TEXT,
  ADD COLUMN "ossAccessKeyId" TEXT,
  ADD COLUMN "ossAccessKeySecretEncrypted" TEXT,
  ADD COLUMN "ossCustomDomain" TEXT,
  ADD COLUMN "ossPathPrefix" TEXT NOT NULL DEFAULT 'nobe';

ALTER TABLE "processed_image"
  ADD COLUMN "sourceStorageKey" TEXT,
  ADD COLUMN "resultStorageKey" TEXT,
  ADD COLUMN "layerStorageKeysJson" TEXT;
