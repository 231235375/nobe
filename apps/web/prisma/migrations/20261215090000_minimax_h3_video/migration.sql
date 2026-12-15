ALTER TABLE "site_setting"
  ADD COLUMN "minimaxH3ApiKeyEncrypted" TEXT,
  ADD COLUMN "videoApiEnabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "videoPointsPerSecond" INTEGER NOT NULL DEFAULT 1;

CREATE TABLE "video_generation_task" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "providerTaskId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'processing',
  "prompt" TEXT NOT NULL,
  "originalName" TEXT NOT NULL,
  "fileName" TEXT,
  "resolution" TEXT NOT NULL,
  "duration" INTEGER NOT NULL,
  "aspectRatio" TEXT NOT NULL,
  "pointsCost" INTEGER NOT NULL DEFAULT 0,
  "error" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "video_generation_task_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "video_generation_task_providerTaskId_key" ON "video_generation_task"("providerTaskId");
CREATE INDEX "video_generation_task_userId_createdAt_idx" ON "video_generation_task"("userId", "createdAt");
CREATE INDEX "video_generation_task_userId_status_idx" ON "video_generation_task"("userId", "status");
ALTER TABLE "video_generation_task" ADD CONSTRAINT "video_generation_task_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
