ALTER TABLE "site_setting"
ADD COLUMN "briaDisplayName" TEXT NOT NULL DEFAULT 'Bria RMBG 3.0',
ADD COLUMN "briaDescription" TEXT NOT NULL DEFAULT '快速一键智能抠图，精准识别主体并保留边缘细节。',
ADD COLUMN "nanoDisplayName" TEXT NOT NULL DEFAULT 'Nano Banana 3',
ADD COLUMN "nanoDescription" TEXT NOT NULL DEFAULT 'AI 精细抠图，支持自定义描述词与蒙版控制。';
