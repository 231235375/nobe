ALTER TABLE "site_setting"
  ADD COLUMN "dailyCheckinPoints" INTEGER NOT NULL DEFAULT 5,
  ADD COLUMN "checkin7DayThreshold" INTEGER NOT NULL DEFAULT 7,
  ADD COLUMN "checkin7DayBonusPoints" INTEGER NOT NULL DEFAULT 20,
  ADD COLUMN "checkin30DayThreshold" INTEGER NOT NULL DEFAULT 30,
  ADD COLUMN "checkin30DayBonusPoints" INTEGER NOT NULL DEFAULT 100;

CREATE TABLE "daily_checkin" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "dateKey" TEXT NOT NULL,
  "streakDays" INTEGER NOT NULL,
  "dailyPoints" INTEGER NOT NULL,
  "bonusPoints" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "daily_checkin_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "daily_checkin_userId_dateKey_key" ON "daily_checkin"("userId", "dateKey");
CREATE INDEX "daily_checkin_userId_dateKey_idx" ON "daily_checkin"("userId", "dateKey");
ALTER TABLE "daily_checkin" ADD CONSTRAINT "daily_checkin_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
