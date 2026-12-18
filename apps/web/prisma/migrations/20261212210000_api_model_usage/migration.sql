ALTER TABLE "processed_image" ADD COLUMN "apiModel" TEXT NOT NULL DEFAULT 'bria_rmbg_3';
ALTER TABLE "points_transaction" ADD COLUMN "apiModel" TEXT;

-- Existing image-processing charges were made by Bria before model tracking existed.
UPDATE "points_transaction"
SET "apiModel" = 'bria_rmbg_3'
WHERE "type" = 'background_removal' AND "apiModel" IS NULL;

-- Match historical refunds to their original processing charge so net consumption is accurate.
UPDATE "points_transaction" AS refund
SET "apiModel" = charge."apiModel"
FROM "points_transaction" AS charge
WHERE refund."type" = 'processing_refund'
  AND charge."type" = 'background_removal'
  AND refund."transactionKey" = 'refund:' || charge."transactionKey"
  AND refund."apiModel" IS NULL;
