CREATE TABLE "nano_processing_task" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "localTaskId" TEXT NOT NULL,
  "providerTaskId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'processing',
  "resultUrlsJson" TEXT,
  "error" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "nano_processing_task_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "nano_processing_task_providerTaskId_key" ON "nano_processing_task"("providerTaskId");
CREATE UNIQUE INDEX "nano_processing_task_userId_localTaskId_key" ON "nano_processing_task"("userId", "localTaskId");
CREATE INDEX "nano_processing_task_userId_status_createdAt_idx" ON "nano_processing_task"("userId", "status", "createdAt");
ALTER TABLE "nano_processing_task" ADD CONSTRAINT "nano_processing_task_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
