import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const maxDuration = 180;

const MAX_FILE_SIZE = 50 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic"]);

class InsufficientPointsError extends Error {}

function extensionFor(file: File) {
  const ext = path.extname(file.name).toLowerCase();
  if ([".jpg", ".jpeg", ".png", ".webp", ".heic"].includes(ext)) return ext;
  return file.type === "image/png" ? ".png" : file.type === "image/webp" ? ".webp" : file.type === "image/heic" ? ".heic" : ".jpg";
}

async function refundPoint(userId: string, taskId: string) {
  const transactionKey = `refund:${userId}:${taskId}`;
  await prisma.$transaction(async (tx) => {
    const existing = await tx.pointsTransaction.findUnique({ where: { transactionKey } });
    if (existing) return;
    await tx.pointsAccount.upsert({
      where: { userId },
      create: { userId, balance: 1 },
      update: { balance: { increment: 1 } },
    });
    await tx.pointsTransaction.create({
      data: { userId, amount: 1, type: "processing_refund", transactionKey },
    });
  });
}

async function rewardFirstReferral(userId: string) {
  await prisma.$transaction(async (tx) => {
    const invitation = await tx.invitation.findUnique({ where: { invitedUserId: userId } });
    if (!invitation || invitation.status !== "pending") return;

    const changed = await tx.invitation.updateMany({
      where: { id: invitation.id, status: "pending" },
      data: { status: "rewarded", rewardedAt: new Date() },
    });
    if (changed.count !== 1) return;

    await tx.pointsAccount.upsert({
      where: { userId: invitation.inviterId },
      create: { userId: invitation.inviterId, balance: 10 },
      update: { balance: { increment: 10 } },
    });
    await tx.pointsAccount.upsert({
      where: { userId },
      create: { userId, balance: 5 },
      update: { balance: { increment: 5 } },
    });
    await tx.pointsTransaction.createMany({
      data: [
        { userId: invitation.inviterId, amount: 10, type: "referral_reward", transactionKey: `referral-inviter:${invitation.id}` },
        { userId, amount: 5, type: "referral_signup_reward", transactionKey: `referral-invitee:${invitation.id}` },
      ],
      skipDuplicates: true,
    });
  });
}

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const apiKey = process.env.PHOTOROOM_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Image processing is not configured yet." }, { status: 503 });

  let sourcePath: string | undefined;
  let resultPath: string | undefined;
  let taskId = "";
  let pointsReserved = false;

  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Please select an image file." }, { status: 400 });
    if (!ALLOWED_TYPES.has(file.type)) return NextResponse.json({ error: "Supported formats: PNG, JPG, WEBP and HEIC." }, { status: 415 });
    if (file.size <= 0 || file.size > MAX_FILE_SIZE) return NextResponse.json({ error: "Image size must be between 1 byte and 50 MB." }, { status: 413 });

    const suppliedTaskId = form.get("taskId");
    taskId = typeof suppliedTaskId === "string" && suppliedTaskId.length <= 128 ? suppliedTaskId : randomUUID();
    if (!/^[a-zA-Z0-9_-]+$/.test(taskId)) return NextResponse.json({ error: "Invalid processing task ID." }, { status: 400 });

    const existingImage = await prisma.processedImage.findFirst({
      where: { userId: session.user.id, taskId },
    });
    if (existingImage) {
      return NextResponse.json({
        image: { id: existingImage.id, originalName: existingImage.originalName, sourceUrl: existingImage.sourceUrl, resultUrl: existingImage.resultUrl, createdAt: existingImage.createdAt },
      });
    }

    const chargeKey = `process:${session.user.id}:${taskId}`;
    const priorCharge = await prisma.pointsTransaction.findUnique({ where: { transactionKey: chargeKey } });
    if (priorCharge) return NextResponse.json({ error: "This task has already been submitted." }, { status: 409 });

    await prisma.$transaction(async (tx) => {
      await tx.pointsAccount.upsert({
        where: { userId: session.user.id },
        create: { userId: session.user.id, balance: 0 },
        update: {},
      });
      const debit = await tx.pointsAccount.updateMany({
        where: { userId: session.user.id, balance: { gte: 1 } },
        data: { balance: { decrement: 1 } },
      });
      if (debit.count !== 1) throw new InsufficientPointsError("Not enough points");
      await tx.pointsTransaction.create({
        data: { userId: session.user.id, amount: -1, type: "background_removal", transactionKey: chargeKey },
      });
    });
    pointsReserved = true;

    const body = new FormData();
    body.append("image_file", file, file.name);
    body.append("format", "png");

    const response = await fetch("https://sdk.photoroom.com/v1/segment", {
      method: "POST",
      headers: { "x-api-key": apiKey },
      body,
      signal: AbortSignal.timeout(150000),
      cache: "no-store",
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error("Photoroom API failed:", response.status, detail.slice(0, 500));
      await refundPoint(session.user.id, taskId);
      pointsReserved = false;
      return NextResponse.json(
        { error: response.status === 429 ? "Image service is busy. Please try again shortly." : "Image processing failed. Your point has been refunded." },
        { status: response.status === 429 ? 429 : 502 }
      );
    }

    const result = Buffer.from(await response.arrayBuffer());
    if (!result.length || response.headers.get("content-type")?.includes("application/json")) {
      await refundPoint(session.user.id, taskId);
      pointsReserved = false;
      return NextResponse.json({ error: "The image service returned an invalid result. Your point has been refunded." }, { status: 502 });
    }

    const id = randomUUID();
    const userDir = path.join(process.env.NOBE_STORAGE_DIR || "/data/nobe-images", session.user.id);
    await mkdir(userDir, { recursive: true });
    sourcePath = path.join(userDir, id + "-source" + extensionFor(file));
    resultPath = path.join(userDir, id + "-result.png");

    await writeFile(sourcePath, Buffer.from(await file.arrayBuffer()), { flag: "wx" });
    await writeFile(resultPath, result, { flag: "wx" });

    const image = await prisma.processedImage.create({
      data: {
        id,
        userId: session.user.id,
        taskId,
        originalName: file.name.slice(0, 255),
        sourceUrl: `/api/images/${id}?variant=source`,
        resultUrl: `/api/images/${id}?variant=result`,
      },
    });

    pointsReserved = false;
    try {
      await rewardFirstReferral(session.user.id);
    } catch (rewardError) {
      console.error("Referral reward could not be applied:", rewardError);
    }

    return NextResponse.json({
      image: { id: image.id, originalName: image.originalName, sourceUrl: image.sourceUrl, resultUrl: image.resultUrl, createdAt: image.createdAt },
    });
  } catch (error) {
    if (sourcePath) await unlink(sourcePath).catch(() => undefined);
    if (resultPath) await unlink(resultPath).catch(() => undefined);
    if (pointsReserved && taskId) {
      try {
        await refundPoint(session.user.id, taskId);
      } catch (refundError) {
        console.error("Failed to refund processing point:", refundError);
      }
    }
    if (error instanceof InsufficientPointsError) {
      return NextResponse.json({ error: "You have no points left. Invite a friend or contact support." }, { status: 402 });
    }
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "This task has already been submitted." }, { status: 409 });
    }
    console.error("Image processing request failed:", error);
    const message = error instanceof Error && error.name === "TimeoutError"
      ? "Image processing timed out. Your point has been refunded."
      : "Unable to process this image. Your point has been refunded.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
