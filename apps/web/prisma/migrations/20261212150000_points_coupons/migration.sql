CREATE TABLE "points_coupon" (
    "id" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "codeHint" TEXT NOT NULL,
    "points" INTEGER NOT NULL,
    "expiresAt" TIMESTAMP(3),
    "disabledAt" TIMESTAMP(3),
    "redeemedAt" TIMESTAMP(3),
    "redeemedById" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "points_coupon_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "points_coupon_codeHash_key" ON "points_coupon"("codeHash");
CREATE INDEX "points_coupon_batchId_idx" ON "points_coupon"("batchId");
CREATE INDEX "points_coupon_redeemedAt_expiresAt_idx" ON "points_coupon"("redeemedAt", "expiresAt");
