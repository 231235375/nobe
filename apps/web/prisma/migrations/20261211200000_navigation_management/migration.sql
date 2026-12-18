CREATE TABLE "navigation_item" (
  "id" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "url" TEXT NOT NULL,
  "parentId" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "showOnHome" BOOLEAN NOT NULL DEFAULT true,
  "showInApp" BOOLEAN NOT NULL DEFAULT false,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "navigation_item_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "navigation_item_parentId_sortOrder_idx" ON "navigation_item"("parentId", "sortOrder");
ALTER TABLE "navigation_item" ADD CONSTRAINT "navigation_item_parentId_fkey"
FOREIGN KEY ("parentId") REFERENCES "navigation_item"("id") ON DELETE CASCADE ON UPDATE CASCADE;
