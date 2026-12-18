-- Nobe points, referral and processing idempotency foundation
ALTER TABLE "user"
  ADD COLUMN "role" TEXT NOT NULL DEFAULT 'user',
  ADD COLUMN "referralCode" TEXT;

UPDATE "user"
SET "referralCode" = replace(gen_random_uuid()::text, '-', '')
WHERE "referralCode" IS NULL;

ALTER TABLE "user"
  ALTER COLUMN "referralCode" SET NOT NULL;

CREATE UNIQUE INDEX "user_referralCode_key" ON "user"("referralCode");

ALTER TABLE "processed_image"
  ADD COLUMN "taskId" TEXT;

CREATE UNIQUE INDEX "processed_image_userId_taskId_key" ON "processed_image"("userId", "taskId");

CREATE TABLE "points_account" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "balance" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "points_account_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "points_account_userId_key" ON "points_account"("userId");

ALTER TABLE "points_account"
  ADD CONSTRAINT "points_account_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "points_transaction" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "amount" INTEGER NOT NULL,
  "type" TEXT NOT NULL,
  "transactionKey" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "points_transaction_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "points_transaction_transactionKey_key" ON "points_transaction"("transactionKey");
CREATE INDEX "points_transaction_userId_createdAt_idx" ON "points_transaction"("userId", "createdAt");

ALTER TABLE "points_transaction"
  ADD CONSTRAINT "points_transaction_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "invitation" (
  "id" TEXT NOT NULL,
  "inviterId" TEXT NOT NULL,
  "invitedUserId" TEXT NOT NULL,
  "referralCode" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "rewardedAt" TIMESTAMP(3),
  CONSTRAINT "invitation_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "invitation_invitedUserId_key" ON "invitation"("invitedUserId");
CREATE INDEX "invitation_inviterId_createdAt_idx" ON "invitation"("inviterId", "createdAt");

ALTER TABLE "invitation"
  ADD CONSTRAINT "invitation_inviterId_fkey"
  FOREIGN KEY ("inviterId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "invitation"
  ADD CONSTRAINT "invitation_invitedUserId_fkey"
  FOREIGN KEY ("invitedUserId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Existing accounts also receive the one-time welcome grant.
INSERT INTO "points_account" ("id", "userId", "balance", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, "id", 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "user"
ON CONFLICT ("userId") DO NOTHING;

INSERT INTO "points_transaction" ("id", "userId", "amount", "type", "transactionKey", "createdAt")
SELECT gen_random_uuid()::text, "id", 10, 'signup_bonus', 'signup:' || "id", CURRENT_TIMESTAMP
FROM "user"
ON CONFLICT ("transactionKey") DO NOTHING;

ALTER TABLE "points_transaction" ADD COLUMN "description" TEXT;
ALTER TABLE "points_transaction" ADD COLUMN "createdById" TEXT;
