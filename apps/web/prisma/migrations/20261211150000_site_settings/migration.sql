CREATE TABLE "site_setting" (
  "id" TEXT NOT NULL DEFAULT 'global',
  "siteName" TEXT NOT NULL DEFAULT 'Nobe',
  "description" TEXT NOT NULL DEFAULT 'Remove image backgrounds with AI. Upload, process, and download transparent PNG images in seconds.',
  "keywords" TEXT NOT NULL DEFAULT 'AI background remover, background removal, transparent PNG, image editing',
  "footerText" TEXT NOT NULL DEFAULT 'Powered by Nobe',
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "site_setting_pkey" PRIMARY KEY ("id")
);
