import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const TIME_ZONE = "Asia/Shanghai";
const DEFAULT_RULES = {
  dailyCheckinPoints: 5,
  checkin7DayThreshold: 7,
  checkin7DayBonusPoints: 20,
  checkin30DayThreshold: 30,
  checkin30DayBonusPoints: 100,
};

function getDateKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
}

function previousDateKey(dateKey: string) {
  const [year = 1970, month = 1, day = 1] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day - 1));
  return date.toISOString().slice(0, 10);
}

async function getRules() {
  const settings = await prisma.siteSetting.findUnique({
    where: { id: "global" },
    select: {
      dailyCheckinPoints: true,
      checkin7DayThreshold: true,
      checkin7DayBonusPoints: true,
      checkin30DayThreshold: true,
      checkin30DayBonusPoints: true,
    },
  });
  return {
    dailyCheckinPoints: settings?.dailyCheckinPoints ?? DEFAULT_RULES.dailyCheckinPoints,
    checkin7DayThreshold: settings?.checkin7DayThreshold ?? DEFAULT_RULES.checkin7DayThreshold,
    checkin7DayBonusPoints: settings?.checkin7DayBonusPoints ?? DEFAULT_RULES.checkin7DayBonusPoints,
    checkin30DayThreshold: settings?.checkin30DayThreshold ?? DEFAULT_RULES.checkin30DayThreshold,
    checkin30DayBonusPoints: settings?.checkin30DayBonusPoints ?? DEFAULT_RULES.checkin30DayBonusPoints,
  };
}

async function getCheckinStatus(userId: string, rules: typeof DEFAULT_RULES) {
  const today = getDateKey();
  const latest = await prisma.dailyCheckin.findFirst({
    where: { userId },
    orderBy: { dateKey: "desc" },
    select: { dateKey: true, streakDays: true, dailyPoints: true, bonusPoints: true },
  });
  const checkedInToday = latest?.dateKey === today;
  const isStreakActive = latest?.dateKey === today || latest?.dateKey === previousDateKey(today);
  return {
    today,
    checkedInToday,
    streakDays: isStreakActive ? latest?.streakDays ?? 0 : 0,
    lastCheckinDate: latest?.dateKey ?? null,
    todayRewardPoints: rules.dailyCheckinPoints + (checkedInToday ? latest?.bonusPoints ?? 0 : 0),
    todayBonusPoints: checkedInToday ? latest?.bonusPoints ?? 0 : 0,
    rules,
  };
}

async function requireUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user?.id ?? null;
}

export async function GET() {
  const rules = await getRules();
  const userId = await requireUser();
  if (!userId) return NextResponse.json({ rules }, { headers: { "Cache-Control": "no-store" } });
  const status = await getCheckinStatus(userId, rules);
  return NextResponse.json(status, { headers: { "Cache-Control": "no-store" } });
}

export async function POST() {
  const userId = await requireUser();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rules = await getRules();
  const today = getDateKey();
  const existing = await prisma.dailyCheckin.findUnique({
    where: { userId_dateKey: { userId, dateKey: today } },
  });
  if (existing) {
    const status = await getCheckinStatus(userId, rules);
    return NextResponse.json({ ...status, alreadyCheckedIn: true, pointsAwarded: 0 });
  }

  const latest = await prisma.dailyCheckin.findFirst({
    where: { userId },
    orderBy: { dateKey: "desc" },
    select: { dateKey: true, streakDays: true },
  });
  const streakDays = latest?.dateKey === previousDateKey(today) ? latest.streakDays + 1 : 1;
  let bonusPoints = 0;
  const bonusLabels: string[] = [];
  if (streakDays === rules.checkin7DayThreshold) {
    bonusPoints += rules.checkin7DayBonusPoints;
    if (rules.checkin7DayBonusPoints > 0) bonusLabels.push(`连续签到 ${rules.checkin7DayThreshold} 天奖励`);
  }
  if (streakDays === rules.checkin30DayThreshold) {
    bonusPoints += rules.checkin30DayBonusPoints;
    if (rules.checkin30DayBonusPoints > 0) bonusLabels.push(`连续签到 ${rules.checkin30DayThreshold} 天奖励`);
  }
  const totalPoints = rules.dailyCheckinPoints + bonusPoints;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.dailyCheckin.create({
        data: { userId, dateKey: today, streakDays, dailyPoints: rules.dailyCheckinPoints, bonusPoints },
      });
      await tx.pointsAccount.upsert({
        where: { userId },
        create: { userId, balance: totalPoints },
        update: { balance: { increment: totalPoints } },
      });
      await tx.pointsTransaction.create({
        data: {
          userId,
          amount: totalPoints,
          type: "daily_checkin",
          transactionKey: `checkin:${userId}:${today}`,
          description: bonusLabels.length
            ? `每日签到奖励 + 连续签到奖励（${bonusLabels.join("、")}）`
            : "每日签到奖励",
        },
      });
    });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      const status = await getCheckinStatus(userId, rules);
      return NextResponse.json({ ...status, alreadyCheckedIn: true, pointsAwarded: 0 });
    }
    console.error("Daily check-in failed:", error);
    return NextResponse.json({ error: "签到失败，请稍后重试。" }, { status: 500 });
  }

  const [status, account] = await Promise.all([
    getCheckinStatus(userId, rules),
    prisma.pointsAccount.findUnique({ where: { userId }, select: { balance: true } }),
  ]);
  return NextResponse.json({
    ...status,
    success: true,
    alreadyCheckedIn: false,
    pointsAwarded: totalPoints,
    dailyPoints: rules.dailyCheckinPoints,
    bonusPoints,
    balance: account?.balance ?? 0,
  });
}
