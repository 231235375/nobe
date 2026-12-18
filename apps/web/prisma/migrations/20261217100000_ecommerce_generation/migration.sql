ALTER TABLE "site_setting"
  ADD COLUMN "ecommerceGptEnabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "ecommerceGptPointsCost" INTEGER NOT NULL DEFAULT 5,
  ADD COLUMN "ecommerceNanoEnabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "ecommerceNanoPointsCost" INTEGER NOT NULL DEFAULT 5;

CREATE TABLE "ecommerce_generation_task" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "localTaskId" TEXT NOT NULL,
  "providerTaskId" TEXT NOT NULL,
  "model" TEXT NOT NULL,
  "tool" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'processing',
  "prompt" TEXT NOT NULL,
  "originalName" TEXT NOT NULL,
  "resultUrlsJson" TEXT,
  "error" TEXT,
  "pointsCost" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ecommerce_generation_task_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ecommerce_generation_task_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "ecommerce_generation_task_localTaskId_key" ON "ecommerce_generation_task"("localTaskId");
CREATE UNIQUE INDEX "ecommerce_generation_task_providerTaskId_key" ON "ecommerce_generation_task"("providerTaskId");
CREATE INDEX "ecommerce_generation_task_userId_createdAt_idx" ON "ecommerce_generation_task"("userId", "createdAt");
CREATE INDEX "ecommerce_generation_task_userId_status_idx" ON "ecommerce_generation_task"("userId", "status");
