CREATE TABLE "friend_link" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "url" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "friend_link_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "friend_link_active_sortOrder_idx" ON "friend_link"("active", "sortOrder");
