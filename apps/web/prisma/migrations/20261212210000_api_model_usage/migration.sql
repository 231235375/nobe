ALTER TABLE "processed_image" ADD COLUMN "apiModel" TEXT NOT NULL DEFAULT 'bria_rmbg_3';
ALTER TABLE "points_transaction" ADD COLUMN "apiModel" TEXT;

-- Existing image-processing charges were made by Bria before model tracking existed.
UPDATE "points_transaction"
SET "apiModel" = 'bria_rmbg_3'
WHERE "type" = 'background_removal' AND "apiModel" IS NULL;
