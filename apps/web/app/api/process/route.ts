import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getBriaApiKey } from "@/lib/bria";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redis } from "@/lib/redis";
import { getImageExpiresAt } from "@/lib/image-retention";
import type { Prisma } from "@/generated/prisma/client";
import { getOssConfig, uploadOssObject, buildOssImageKey } from "@/lib/oss";

export const runtime = "nodejs";
export const maxDuration = 180;

const MAX_FILE_SIZE = 50 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

class ProcessError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = "ProcessError";
  }
}

function extensionFor(file: File) {
  const ext = path.extname(file.name).toLowerCase();
  if ([".jpg", ".jpeg", ".png", ".webp"].includes(ext)) return ext;
  return file.type === "image/png" ? ".png" : file.type === "image/webp" ? ".webp" : ".jpg";
}

async function chargePoints(userId: string, taskId: string, amount: number, apiModel: string) {
  if (amount === 0) return;
  await prisma.$transaction(async (tx) => {
    const account = await tx.pointsAccount.updateMany({
      where: { userId, balance: { gte: amount } },
      data: { balance: { decrement: amount } },
    });
    if (account.count !== 1) {
      throw new ProcessError("积分不足，请邀请好友获取积分奖励后再试。", 402);
    }
    await tx.pointsTransaction.create({
      data: {
        userId,
        amount: -amount,
        type: "background_removal",
        apiModel,
        transactionKey: `process:${userId}:${taskId}`,
      },
    });
  });
}


async function rewardReferralAfterFirstSuccessfulProcess(tx: Prisma.TransactionClient, userId: string) {
    const invitation = await tx.invitation.findFirst({
      where: { invitedUserId: userId, status: "pending" },
      select: { id: true, inviterId: true, invitedUserId: true },
    });
    if (!invitation) return;
    const rewardSettings = await tx.siteSetting.findUnique({
      where: { id: "global" },
      select: { inviterRewardPoints: true, inviteeRewardPoints: true },
    });
    const inviterReward = rewardSettings?.inviterRewardPoints ?? 10;
    const inviteeReward = rewardSettings?.inviteeRewardPoints ?? 5;

    const claimed = await tx.invitation.updateMany({
      where: { id: invitation.id, status: "pending" },
      data: { status: "rewarded", rewardedAt: new Date() },
    });
    if (claimed.count !== 1) return;

    await tx.pointsAccount.upsert({
      where: { userId: invitation.inviterId },
      create: { userId: invitation.inviterId, balance: inviterReward },
      update: { balance: { increment: inviterReward } },
    });
    await tx.pointsAccount.upsert({
      where: { userId: invitation.invitedUserId },
      create: { userId: invitation.invitedUserId, balance: inviteeReward },
      update: { balance: { increment: inviteeReward } },
    });

    await tx.pointsTransaction.createMany({
      data: [
        {
          userId: invitation.inviterId,
          amount: inviterReward,
          type: "referral_reward",
          transactionKey: `referral:inviter:${invitation.id}`,
        },
        {
          userId: invitation.invitedUserId,
          amount: inviteeReward,
          type: "referral_bonus",
          transactionKey: `referral:invitee:${invitation.id}`,
        },
      ],
      skipDuplicates: true,
    });
}

async function refundPoints(userId: string, taskId: string, amount: number, apiModel: string) {
  if (amount === 0) return;
  await prisma.$transaction(async (tx) => {
    const key = `refund:process:${userId}:${taskId}`;
    const existing = await tx.pointsTransaction.findUnique({ where: { transactionKey: key } });
    if (existing) return;
    await tx.pointsAccount.update({
      where: { userId },
      data: { balance: { increment: amount } },
    });
    await tx.pointsTransaction.create({
      data: { userId, amount, type: "processing_refund", apiModel, transactionKey: key },
    });
  });
}

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const apiSettings = await prisma.siteSetting.findUnique({ where: { id: "global" }, select: { briaApiEnabled: true } });
  if (apiSettings?.briaApiEnabled === false) return NextResponse.json({ error: "Bria RMBG 3.0 当前暂未开放使用。" }, { status: 403 });

  const apiKey = await getBriaApiKey();
  if (!apiKey) return NextResponse.json({ error: "Image processing is not configured yet." }, { status: 503 });

  try {
    const rateKey = `nobe:process-rate:${session.user.id}`;
    const [attempts] = await redis.multi().incr(rateKey).expire(rateKey, 60, "NX").execTyped();
    if (attempts > 20) {
      return NextResponse.json(
        { error: "Too many images submitted. Please wait a minute and try again." },
        { status: 429, headers: { "Retry-After": "60" } }
      );
    }
  } catch (error) {
    console.error("Image processing rate limit unavailable:", error);
    return NextResponse.json({ error: "Image processing is temporarily unavailable. Please try again." }, { status: 503 });
  }

  let sourcePath: string | undefined;
  let resultPath: string | undefined;
  let chargedPoints = 0;
  let taskId: string | undefined;
  const apiModel = "bria_rmbg_3";

  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please select an image file." }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json({ error: "Supported formats: PNG, JPG, WEBP and HEIC." }, { status: 415 });
    }
    const header = Buffer.from(await file.slice(0, 12).arrayBuffer());
    const isPng = header.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const isJpeg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
    const isWebp = header.toString("ascii", 0, 4) === "RIFF" && header.toString("ascii", 8, 12) === "WEBP";
    if (!isPng && !isJpeg && !isWebp) {
      return NextResponse.json({ error: "The uploaded file is not a valid supported image." }, { status: 415 });
    }
    if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "Image size must be between 1 byte and 50 MB." }, { status: 413 });
    }

    const submittedTaskId = form.get("taskId");
    taskId = typeof submittedTaskId === "string" && /^[a-zA-Z0-9_-]{8,128}$/.test(submittedTaskId) ? submittedTaskId : randomUUID();
    const previousImage = await prisma.processedImage.findFirst({ where: { userId: session.user.id, taskId } });
    if (previousImage) {
      return NextResponse.json({ image: { id: previousImage.id, originalName: previousImage.originalName, sourceUrl: previousImage.sourceUrl, resultUrl: previousImage.resultUrl, createdAt: previousImage.createdAt, expiresAt: getImageExpiresAt(previousImage.createdAt).toISOString() } });
    }
    const pointSettings = await prisma.siteSetting.findUnique({ where: { id: "global" }, select: { pointsPerImage: true, briaPointsCost: true } });
    const pointsCost = pointSettings?.briaPointsCost ?? pointSettings?.pointsPerImage ?? 1;
    await chargePoints(session.user.id, taskId, pointsCost, apiModel);
    chargedPoints = pointsCost;

    const imageBase64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    const submitResponse = await fetch("https://engine.prod.bria-api.com/v2/image/edit/remove_background", {
      method: "POST",
      headers: { "api_token": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        image: imageBase64,
        model: "RMBG3",
        preserve_alpha: true,
      }),
      signal: AbortSignal.timeout(30000),
      cache: "no-store",
    });

    if (!submitResponse.ok) {
      const detail = await submitResponse.text().catch(() => "");
      console.error("Bria RMBG 3.0 submission failed:", submitResponse.status, detail.slice(0, 500));
      if (submitResponse.status === 429) throw new ProcessError("Image service is busy. Please try again shortly.", 429);
      if (submitResponse.status === 401 || submitResponse.status === 403) throw new ProcessError("Bria API authentication failed. Please check the API Key in admin settings.", 502);
      if (submitResponse.status === 413) throw new ProcessError("The image is too large for the image service.", 413);
      if (submitResponse.status === 415) throw new ProcessError("Bria only accepts JPEG, PNG and WEBP images.", 415);
      throw new ProcessError("Image processing could not be started. Your point will be refunded.", 502);
    }

    const submission = await submitResponse.json().catch(() => null) as {
      request_id?: string;
      result?: { image_url?: string };
    } | null;
    let resultUrl = submission?.result?.image_url;

    if (!resultUrl && submission?.request_id) {
      const requestId = submission.request_id;
      const deadline = Date.now() + 110000;
      let completed = false;

      while (Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        const statusResponse = await fetch(
          `https://engine.prod.bria-api.com/v2/status/${encodeURIComponent(requestId)}`,
          {
            method: "GET",
            headers: { "api_token": apiKey },
            signal: AbortSignal.timeout(15000),
            cache: "no-store",
          },
        );

        if (!statusResponse.ok) {
          const detail = await statusResponse.text().catch(() => "");
          console.error("Bria RMBG 3.0 status check failed:", statusResponse.status, detail.slice(0, 300));
          throw new ProcessError("Unable to check image processing status. Your point will be refunded.", 502);
        }

        const status = await statusResponse.json().catch(() => null) as {
          status?: string;
          result?: { image_url?: string };
          error?: { message?: string };
        } | null;

        if (status?.status === "COMPLETED") {
          resultUrl = status.result?.image_url;
          completed = true;
          break;
        }
        if (status?.status === "ERROR" || status?.status === "UNKNOWN") {
          console.error("Bria RMBG 3.0 job failed:", requestId, status.error?.message || status.status);
          throw new ProcessError("Bria could not process this image. Your point will be refunded.", 502);
        }
      }

      if (!completed) {
        throw new ProcessError("Image processing timed out. Your point will be refunded.", 504);
      }
    }

    if (typeof resultUrl !== "string" || !resultUrl.startsWith("https://")) {
      throw new ProcessError("Bria returned an invalid result URL.", 502);
    }
    const resultResponse = await fetch(resultUrl, { signal: AbortSignal.timeout(30000), cache: "no-store" });
    if (!resultResponse.ok) throw new ProcessError("Unable to download the processed image from Bria.", 502);
    const result = Buffer.from(await resultResponse.arrayBuffer());
    const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    if (result.length < 8 || !result.subarray(0, 8).equals(pngSignature)) {
      throw new ProcessError("Bria returned an invalid PNG result.", 502);
    }

    const userDir = path.join(process.env.NOBE_STORAGE_DIR || "/data/nobe-images", session.user.id);
    await mkdir(userDir, { recursive: true });
    const imageId = randomUUID();
    sourcePath = path.join(userDir, imageId + "-source" + extensionFor(file));
    resultPath = path.join(userDir, imageId + "-result.png");

    await writeFile(sourcePath, Buffer.from(await file.arrayBuffer()), { flag: "wx" });
    await writeFile(resultPath, result, { flag: "wx" });

    let sourceStorageKey: string | null = null;
    let resultStorageKey: string | null = null;
    const ossConfig = await getOssConfig();
    if (ossConfig) {
      sourceStorageKey = buildOssImageKey(session.user.id, imageId, "source" + extensionFor(file), ossConfig.pathPrefix);
      resultStorageKey = buildOssImageKey(session.user.id, imageId, "result.png", ossConfig.pathPrefix);
      await uploadOssObject(sourceStorageKey, Buffer.from(await file.arrayBuffer()), file.type || "application/octet-stream");
      await uploadOssObject(resultStorageKey, result, "image/png");
    }

    const image = await prisma.$transaction(async (tx) => {
      const savedImage = await tx.processedImage.create({
        data: {
          id: imageId,
          taskId,
          apiModel,
          userId: session.user.id,
          originalName: file.name.slice(0, 255),
          sourceUrl: `/api/images/${imageId}?variant=source`,
          resultUrl: `/api/images/${imageId}?variant=result`,
          sourceStorageKey,
          resultStorageKey,
        },
      });
      await rewardReferralAfterFirstSuccessfulProcess(tx, session.user.id);
      return savedImage;
    });

    if (sourceStorageKey && resultStorageKey) {
      await Promise.all([unlink(sourcePath).catch(() => undefined), unlink(resultPath).catch(() => undefined)]);
      sourcePath = undefined; resultPath = undefined;
    }

    return NextResponse.json({
      image: {
        id: image.id,
        originalName: image.originalName,
        sourceUrl: image.sourceUrl,
        resultUrl: image.resultUrl,
        createdAt: image.createdAt,
        expiresAt: getImageExpiresAt(image.createdAt).toISOString(),
      },
    });
  } catch (error) {
    if (sourcePath) await unlink(sourcePath).catch(() => undefined);
    if (resultPath) await unlink(resultPath).catch(() => undefined);
    if (chargedPoints > 0 && taskId) {
      try {
        await refundPoints(session.user.id, taskId, chargedPoints, apiModel);
      } catch (refundError) {
        console.error("Failed to refund processing point:", refundError);
      }
    }
    console.error("Image processing request failed:", error);
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "This processing task has already been submitted." }, { status: 409 });
    }
    if (error instanceof ProcessError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    const message = error instanceof Error && error.name === "TimeoutError"
      ? "Image processing timed out. Your point has been refunded."
      : "Unable to process this image right now. Your point has been refunded.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
