ALTER TABLE "site_setting"
ADD COLUMN "paymentPackagesJson" TEXT NOT NULL DEFAULT '[]',
ADD COLUMN "alipayOfficialEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "alipayOfficialAppId" TEXT,
ADD COLUMN "alipayOfficialGateway" TEXT NOT NULL DEFAULT 'https://openapi.alipay.com/gateway.do',
ADD COLUMN "alipayOfficialNotifyUrl" TEXT,
ADD COLUMN "alipayOfficialReturnUrl" TEXT;
