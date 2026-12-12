ALTER TABLE "site_setting" ADD COLUMN "grsaiApiKeyEncrypted" TEXT;

UPDATE "site_setting"
SET "nanoDescription" = 'AI 精细抠图，支持自定义描述词与透明背景。'
WHERE "nanoDescription" = 'AI 精细抠图，支持自定义描述词与蒙版控制。';
