import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseLocalizedFields, mergeLocalizedFields } from "@/lib/content-i18n";

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { email: true, role: true },
  });
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (user?.role !== "admin" && !(adminEmail && user?.email.toLowerCase() === adminEmail)) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { adminId: session.user.id };
}

export async function POST(request: NextRequest) {
  const access = await requireAdmin();
  if ("error" in access) return access.error;

  try {
    const body = await request.json();
    const uid = Number(body.uid);
    const amount = Number(body.amount);
    const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 200) : "";
    if (!Number.isSafeInteger(uid) || uid <= 0 || !Number.isSafeInteger(amount) || amount === 0 || Math.abs(amount) > 10000) {
      return NextResponse.json({ error: "请输入有效的用户 UID，并填写非零整数积分变动（最多 10,000）。" }, { status: 400 });
    }

    const targetUser = await prisma.user.findUnique({ where: { uid }, select: { id: true } });
    if (!targetUser) return NextResponse.json({ error: "未找到该 UID 对应的用户。" }, { status: 404 });
    const userId = targetUser.id;
    const adjustmentReason = reason || "管理员手动调整积分";

    await prisma.$transaction(async (tx) => {
      if (amount > 0) {
        await tx.pointsAccount.upsert({
          where: { userId },
          create: { userId, balance: amount },
          update: { balance: { increment: amount } },
        });
      } else {
        const result = await tx.pointsAccount.updateMany({
          where: { userId, balance: { gte: Math.abs(amount) } },
          data: { balance: { decrement: Math.abs(amount) } },
        });
        if (result.count !== 1) throw new Error("USER_NOT_FOUND_OR_INSUFFICIENT_POINTS");
      }

      await tx.pointsTransaction.create({
        data: {
          userId,
          amount,
          type: "admin_adjustment",
          description: adjustmentReason,
          createdById: access.adminId,
          transactionKey: `admin:${access.adminId}:${randomUUID()}`,
        },
      });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof Error && error.message === "USER_NOT_FOUND_OR_INSUFFICIENT_POINTS") {
      return NextResponse.json({ error: "User not found or balance is insufficient." }, { status: 400 });
    }
    console.error("Admin points adjustment failed:", error);
    return NextResponse.json({ error: "Unable to adjust points." }, { status: 500 });
  }
}


export async function GET() {
  const access = await requireAdmin();
  if ("error" in access) return access.error;
  const settings = await prisma.siteSetting.upsert({
    where: { id: "global" },
    create: { id: "global", pointsPerImage: 1, inviterRewardPoints: 10, inviteeRewardPoints: 5 },
    update: {},
    select: { pointsPerImage: true, briaPointsCost: true, nanoPointsCost: true, briaDisplayName: true, briaDescription: true, nanoDisplayName: true, nanoDescription: true, workspaceUploadHint: true, workspaceIntroText: true, translationsJson: true, briaApiEnabled: true, nanoApiEnabled: true, inviterRewardPoints: true, inviteeRewardPoints: true, nano1KPointsCost: true, nano2KPointsCost: true, nano4KPointsCost: true, nano8KPointsCost: true, dailyCheckinPoints: true, checkin7DayThreshold: true, checkin7DayBonusPoints: true, checkin30DayThreshold: true, checkin30DayBonusPoints: true },
  });
  const translations = parseLocalizedFields(settings.translationsJson);
  const { translationsJson, ...rest } = settings;
  return NextResponse.json({ ...rest, workspaceHomeTitle: translations.workspaceHomeTitle?.zh || "让每一张图片，都更出色。", translations });
}

export async function PUT(request: NextRequest) {
  const access = await requireAdmin();
  if ("error" in access) return access.error;
  const body = await request.json().catch(() => null);
  const current = await prisma.siteSetting.upsert({ where: { id: "global" }, create: { id: "global" }, update: {} });
  const pointsPerImage = Number(body?.pointsPerImage ?? current.pointsPerImage);
  const briaPointsCost = Number(body?.briaPointsCost ?? current.briaPointsCost ?? pointsPerImage);
  const nanoPointsCost = Number(body?.nanoPointsCost ?? current.nanoPointsCost ?? 1);
  const nano1KPointsCost = Number(body?.nano1KPointsCost ?? current.nano1KPointsCost ?? nanoPointsCost);
  const nano2KPointsCost = Number(body?.nano2KPointsCost ?? current.nano2KPointsCost ?? nanoPointsCost);
  const nano4KPointsCost = Number(body?.nano4KPointsCost ?? current.nano4KPointsCost ?? nanoPointsCost);
  const nano8KPointsCost = Number(body?.nano8KPointsCost ?? current.nano8KPointsCost ?? nanoPointsCost);
  const briaDisplayName = typeof body?.briaDisplayName === "string" ? body.briaDisplayName.trim() : current.briaDisplayName;
  const briaDescription = typeof body?.briaDescription === "string" ? body.briaDescription.trim() : current.briaDescription;
  const nanoDisplayName = typeof body?.nanoDisplayName === "string" ? body.nanoDisplayName.trim() : current.nanoDisplayName;
  const nanoDescription = typeof body?.nanoDescription === "string" ? body.nanoDescription.trim() : current.nanoDescription;
  const workspaceUploadHint = typeof body?.workspaceUploadHint === "string" ? body.workspaceUploadHint.trim() : current.workspaceUploadHint;
  const workspaceIntroText = typeof body?.workspaceIntroText === "string" ? body.workspaceIntroText.trim() : current.workspaceIntroText;
  const currentTranslations = parseLocalizedFields(current.translationsJson);
  const mergedTranslations = body?.translations ? mergeLocalizedFields(currentTranslations, body.translations, ["briaDisplayName", "briaDescription", "nanoDisplayName", "nanoDescription", "workspaceUploadHint", "workspaceIntroText"]) : currentTranslations;
  if (typeof body?.workspaceHomeTitle === "string") mergedTranslations.workspaceHomeTitle = { ...(mergedTranslations.workspaceHomeTitle || {}), zh: body.workspaceHomeTitle.trim().slice(0, 240) };
  const translationsJson = JSON.stringify(mergedTranslations);
  const briaApiEnabled = typeof body?.briaApiEnabled === "boolean" ? body.briaApiEnabled : current.briaApiEnabled;
  const nanoApiEnabled = typeof body?.nanoApiEnabled === "boolean" ? body.nanoApiEnabled : current.nanoApiEnabled;
  const inviterRewardPoints = Number(body?.inviterRewardPoints ?? current.inviterRewardPoints);
  const inviteeRewardPoints = Number(body?.inviteeRewardPoints ?? current.inviteeRewardPoints);
  const dailyCheckinPoints = Number(body?.dailyCheckinPoints ?? current.dailyCheckinPoints);
  const checkin7DayThreshold = Number(body?.checkin7DayThreshold ?? current.checkin7DayThreshold);
  const checkin7DayBonusPoints = Number(body?.checkin7DayBonusPoints ?? current.checkin7DayBonusPoints);
  const checkin30DayThreshold = Number(body?.checkin30DayThreshold ?? current.checkin30DayThreshold);
  const checkin30DayBonusPoints = Number(body?.checkin30DayBonusPoints ?? current.checkin30DayBonusPoints);
  if (!Number.isSafeInteger(briaPointsCost) || briaPointsCost < 0 || briaPointsCost > 10000 || !Number.isSafeInteger(nanoPointsCost) || nanoPointsCost < 0 || nanoPointsCost > 10000 || [nano1KPointsCost, nano2KPointsCost, nano4KPointsCost, nano8KPointsCost].some((value) => !Number.isSafeInteger(value) || value < 0 || value > 10000)) {
    return NextResponse.json({ error: "各 API 及 Nano 不同输出尺寸的积分消耗必须是 0 到 10000 之间的整数。" }, { status: 400 });
  }
  if (!briaDisplayName || briaDisplayName.length > 80 || !briaDescription || briaDescription.length > 240 || !nanoDisplayName || nanoDisplayName.length > 80 || !nanoDescription || nanoDescription.length > 240 || !workspaceUploadHint || workspaceUploadHint.length > 240 || !workspaceIntroText || workspaceIntroText.length > 240) {
    return NextResponse.json({ error: "API 名称不能为空且最多 80 个字符，描述不能为空且最多 240 个字符；工作台两行文字均不能为空且最多 240 个字符。" }, { status: 400 });
  }
  if (!Number.isSafeInteger(inviterRewardPoints) || inviterRewardPoints < 0 || inviterRewardPoints > 10000 ||
      !Number.isSafeInteger(inviteeRewardPoints) || inviteeRewardPoints < 0 || inviteeRewardPoints > 10000) {
    return NextResponse.json({ error: "邀请人和受邀人奖励必须是 0 到 10000 之间的整数。" }, { status: 400 });
  }
  if (!Number.isSafeInteger(dailyCheckinPoints) || dailyCheckinPoints < 0 || dailyCheckinPoints > 10000 || !Number.isSafeInteger(checkin7DayThreshold) || checkin7DayThreshold < 2 || checkin7DayThreshold > 3650 || !Number.isSafeInteger(checkin7DayBonusPoints) || checkin7DayBonusPoints < 0 || checkin7DayBonusPoints > 10000 || !Number.isSafeInteger(checkin30DayThreshold) || checkin30DayThreshold <= checkin7DayThreshold || checkin30DayThreshold > 3650 || !Number.isSafeInteger(checkin30DayBonusPoints) || checkin30DayBonusPoints < 0 || checkin30DayBonusPoints > 10000) {
    return NextResponse.json({ error: "签到奖励积分须为 0–10000 的整数；连续签到天数须为 2–3650 天，且第二档天数必须大于第一档。" }, { status: 400 });
  }
  const settings = await prisma.siteSetting.upsert({
    where: { id: "global" },
    create: { id: "global", pointsPerImage: briaPointsCost, briaPointsCost, nanoPointsCost, nano1KPointsCost, nano2KPointsCost, nano4KPointsCost, nano8KPointsCost, briaDisplayName, briaDescription, nanoDisplayName, nanoDescription, workspaceUploadHint, workspaceIntroText, translationsJson, briaApiEnabled, nanoApiEnabled, inviterRewardPoints, inviteeRewardPoints, dailyCheckinPoints, checkin7DayThreshold, checkin7DayBonusPoints, checkin30DayThreshold, checkin30DayBonusPoints },
    update: { pointsPerImage: briaPointsCost, briaPointsCost, nanoPointsCost, nano1KPointsCost, nano2KPointsCost, nano4KPointsCost, nano8KPointsCost, briaDisplayName, briaDescription, nanoDisplayName, nanoDescription, workspaceUploadHint, workspaceIntroText, translationsJson, briaApiEnabled, nanoApiEnabled, inviterRewardPoints, inviteeRewardPoints, dailyCheckinPoints, checkin7DayThreshold, checkin7DayBonusPoints, checkin30DayThreshold, checkin30DayBonusPoints },
    select: { pointsPerImage: true, briaPointsCost: true, nanoPointsCost: true, briaDisplayName: true, briaDescription: true, nanoDisplayName: true, nanoDescription: true, briaApiEnabled: true, nanoApiEnabled: true, inviterRewardPoints: true, inviteeRewardPoints: true, dailyCheckinPoints: true, checkin7DayThreshold: true, checkin7DayBonusPoints: true, checkin30DayThreshold: true, checkin30DayBonusPoints: true },
  });
  return NextResponse.json({ success: true, ...settings });
}
