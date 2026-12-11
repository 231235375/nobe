ALTER TABLE "site_setting"
ADD COLUMN "workspaceUploadHint" TEXT NOT NULL DEFAULT '点击下方区域或拖放图片，开始处理。',
ADD COLUMN "workspaceIntroText" TEXT NOT NULL DEFAULT '专注于精准抠图、保留细节与高品质图像处理的创作空间。';
