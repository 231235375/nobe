import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getGrsAIApiKey } from "@/lib/grsai";
import { getBananaApiKey } from "@/lib/bananaapi";
import { mkdir, writeFile, unlink, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redis } from "@/lib/redis";
import { getImageExpiresAt } from "@/lib/image-retention";
import { getOssConfig, uploadOssObject, buildOssImageKey } from "@/lib/oss";
import type { Prisma } from "@/generated/prisma/client";

export const runtime = "nodejs";
export const maxDuration = 600;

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

async function saveTemporaryProviderAsset(bytes: Buffer, extension: string, publicOrigin: string, paths: string[]) {
  const directory = path.join(process.env.NOBE_STORAGE_DIR || "/data/nobe-images", ".provider-assets");
  await mkdir(directory, { recursive: true });
  const token = randomUUID();
  const filePath = path.join(directory, token + extension);
  await writeFile(filePath, bytes, { flag: "wx" });
  paths.push(filePath);
  return new URL("/api/provider-assets/" + token, publicOrigin).toString();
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

async function runGrsaiHybridCleanup(imageBytes: Buffer, originalBytes: Buffer, apiKey: string, level: "standard" | "detailed", customPrompt: string, nanoPrompt: string) {
  const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (imageBytes.length < 8 || !imageBytes.subarray(0, 8).equals(pngSignature)) {
    throw new Error("Nano Banana 3 result is not a PNG; skip cleanup to preserve transparency.");
  }
  const imageData = `data:image/png;base64,${imageBytes.toString("base64")}`;
  const originalMime = originalBytes.subarray(0, 8).equals(pngSignature) ? "image/png" : originalBytes[0] === 0xff && originalBytes[1] === 0xd8 ? "image/jpeg" : "image/webp";
  const originalData = `data:${originalMime};base64,${originalBytes.toString("base64")}`;
  const intensityInstruction = level === "detailed" ? "请进行更细致的边缘检查，重点识别孤立像素、细小背景碎片和不自然的边缘色块；仍然不得误删真实主体细节。" : "采用标准强度，仅清理明显的背景残留、孤立像素和杂边，优先保留自然边缘与细小细节。";
  const extraInstruction = customPrompt ? ` 用户补充修图要求：${customPrompt}` : "";
  const sourceInstruction = nanoPrompt ? ` Nano Banana 3 原始抠图描述词（用于理解原任务目标）：${nanoPrompt}` : "";
  const prompt = `你将收到两张参考图：第一张是 Nano Banana 3 已处理的透明背景 PNG，第二张是用户上传的原始图片。请以第二张原图为唯一事实依据，对第一张抠图结果进行高精度二次修复。逐项比对两张图，找回第一张中被错误删除、截断或损坏、但确实存在于原图中的主体细节，包括发丝、毛发、手指、细小配件、透明/半透明材质、文字、Logo、镂空和复杂轮廓；只恢复原图可确认的真实内容，绝不臆造。与此同时，检查第一张图主体轮廓之外及透明背景区域，彻底清理游离的透明或半透明像素块、孤立像素、残余背景碎片、漂浮色块、色边、杂点和不自然光晕。保留真实的半透明主体细节，不能把它们误判为垃圾像素。严格保持原主体身份、形状、比例、颜色、纹理、构图、画布尺寸和位置，不得美化、重设计、裁剪或缩放。最终输出背景完全透明的 PNG，边缘自然干净。若没有发现明确问题，则尽量原样保留第一张图。${sourceInstruction}${intensityInstruction}${extraInstruction}`;
  const submitResponse = await fetch("https://grsaiapi.com/v1/api/generate", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "gpt-image-2.6-sunburst",
      prompt,
      images: [imageData, originalData],
      aspectRatio: "auto",
      quality: "high",
      background: "transparent",
      outputFormat: "png",
      replyType: "json",
    }),
    signal: AbortSignal.timeout(120000),
    cache: "no-store",
  });
  if (!submitResponse.ok) {
    const detail = await submitResponse.text().catch(() => "");
    throw new Error(`GrsAI GPT Image submission failed (${submitResponse.status}): ${detail.slice(0, 300)}`);
  }
  const submission = await submitResponse.json().catch(() => null) as {
    id?: string; status?: string; results?: ({ url?: string } | string)[];
    error?: string | { message?: string };
  } | null;
  const extractUrls = (value: typeof submission) => (value?.results || [])
    .map((item) => typeof item === "string" ? item : item?.url)
    .filter((url): url is string => typeof url === "string" && url.startsWith("https://"));
  let resultUrls = extractUrls(submission);
  if (submission && (submission.status === "failed" || submission.status === "error")) {
    const detail = typeof submission.error === "string" ? submission.error : submission.error?.message;
    throw new Error(detail || "GPT Image 智能精修失败。");
  }
  if (resultUrls.length === 0 && submission?.id) {
    const deadline = Date.now() + 150000;
    while (Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      const statusResponse = await fetch(`https://grsaiapi.com/v1/api/result?id=${encodeURIComponent(submission.id)}`, {
        method: "GET",
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(15000),
        cache: "no-store",
      });
      if (!statusResponse.ok) throw new Error("无法查询 GPT Image 智能精修任务状态。");
      const status = await statusResponse.json().catch(() => null) as typeof submission;
      if (status?.status === "succeeded") {
        resultUrls = extractUrls(status);
        break;
      }
      if (status && ["failed", "error", "cancelled"].includes((status.status || "").toLowerCase())) {
        const detail = typeof status.error === "string" ? status.error : status.error?.message;
        throw new Error(detail || "GPT Image 智能精修任务失败。");
      }
    }
  }
  if (!resultUrls[0]) throw new Error("GPT Image 没有返回有效的精修图片。");
  return resultUrls[0];
}

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const apiSettings = await prisma.siteSetting.findUnique({ where: { id: "global" }, select: { nanoApiEnabled: true, nanoProvider: true } });
  if (apiSettings?.nanoApiEnabled === false) return NextResponse.json({ error: "Nano Banana 3 当前暂未开放使用。" }, { status: 403 });

  const provider = apiSettings?.nanoProvider === "bananaapi" ? "bananaapi" : "grsai";
  const apiKey = provider === "bananaapi" ? await getBananaApiKey() : await getGrsAIApiKey();
  if (!apiKey) return NextResponse.json({ error: provider === "bananaapi" ? "BananaAPI Key 尚未配置，请联系管理员。" : "GrsAI API Key 尚未配置，请联系管理员。" }, { status: 503 });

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
  const resultPaths: string[] = [];
  const bananaTempLocalPaths: string[] = [];
  let chargedPoints = 0;
  let doNotRefundOnTimeout = false;
  let submissionStarted = false;
  let providerAccepted = false;
  let providerFailed = false;
  let taskId: string | undefined;
  let providerTaskId: string | undefined;
  const apiModel = "nano_banana_3";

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
    taskId = "nano_" + (typeof submittedTaskId === "string" && /^[a-zA-Z0-9_-]{8,128}$/.test(submittedTaskId) ? submittedTaskId : randomUUID());
    const previousImage = await prisma.processedImage.findFirst({ where: { userId: session.user.id, taskId } });
    if (previousImage) {
      let existingLayers: { url: string; label: string }[] = [];
      try {
        const directory = path.join(process.env.NOBE_STORAGE_DIR || "/data/nobe-images", session.user.id);
        const files = await readdir(directory);
        const layerFiles = files.filter((name) => new RegExp(`^${previousImage.id}-layer-\\d+\\.`).test(name));
        layerFiles.sort((a, b) => Number(a.match(/-layer-(\d+)\./)?.[1] || 0) - Number(b.match(/-layer-(\d+)\./)?.[1] || 0));
        if (layerFiles.length > 0) existingLayers = [
          { url: previousImage.resultUrl, label: "图层 1" },
          ...layerFiles.map((name) => {
            const index = Number(name.match(/-layer-(\d+)\./)?.[1]);
            return { url: `/api/images/${previousImage.id}?variant=layer&index=${index}`, label: `图层 ${index + 1}` };
          }),
        ];
      } catch {
        // Return the primary result if optional layer files are unavailable.
      }
      return NextResponse.json({ image: { id: previousImage.id, originalName: previousImage.originalName, sourceUrl: previousImage.sourceUrl, resultUrl: previousImage.resultUrl, createdAt: previousImage.createdAt, expiresAt: getImageExpiresAt(previousImage.createdAt).toISOString(), layers: existingLayers } });
    }
    const pointSettings = await prisma.siteSetting.findUnique({ where: { id: "global" }, select: { nanoPointsCost: true, nano1KPointsCost: true, nano2KPointsCost: true, nano4KPointsCost: true, nano8KPointsCost: true, nanoHybridCleanupEnabled: true, nanoHybridCleanupPointsCost: true } });
    const submittedImageSize = form.get("imageSize");
    const imageSize = submittedImageSize === "1K" || submittedImageSize === "2K" || submittedImageSize === "4K" || (provider === "bananaapi" && submittedImageSize === "8K") ? submittedImageSize : "2K";
    const pointsCost = imageSize === "1K" ? (pointSettings?.nano1KPointsCost ?? pointSettings?.nanoPointsCost ?? 1)
      : imageSize === "2K" ? (pointSettings?.nano2KPointsCost ?? pointSettings?.nanoPointsCost ?? 1)
      : imageSize === "4K" ? (pointSettings?.nano4KPointsCost ?? pointSettings?.nanoPointsCost ?? 1)
      : (pointSettings?.nano8KPointsCost ?? pointSettings?.nanoPointsCost ?? 1);
    const submittedPrompt = form.get("prompt");
    const customPrompt = typeof submittedPrompt === "string" ? submittedPrompt.trim() : "";
    if (customPrompt.length > 4000) throw new ProcessError("描述词不能超过 4000 个字符。", 400);
    const mode = form.get("mode") === "layers" ? "layers" : "background";
    const hybridCleanupRequested = form.get("hybridCleanup") === "true";
    const submittedCleanupLevel = form.get("hybridCleanupLevel");
    const hybridCleanupLevel: "standard" | "detailed" = submittedCleanupLevel === "detailed" ? "detailed" : "standard";
    const submittedCleanupPrompt = form.get("hybridCleanupPrompt");
    const hybridCleanupPrompt = typeof submittedCleanupPrompt === "string" ? submittedCleanupPrompt.trim() : "";
    if (hybridCleanupPrompt.length > 1000) throw new ProcessError("混合修图补充要求不能超过 1000 个字符。", 400);
    const systemPrompt = mode === "layers"
      ? "请将图片中的主要视觉元素进行专业图层拆分。识别并分离每一个独立的前景对象、人物、物品、文字、装饰元素及可独立编辑的部分，每个元素分别输出为一张独立的 PNG 透明背景图层。保持每个图层在原图中的位置、尺寸、比例、颜色、纹理和细节，不要重新设计、裁剪或改变元素。不同元素不要合并到同一图层，背景不需要单独输出，图层之间应便于在图像编辑软件中按原位置叠加还原原图。"
      : "请使用结合图像分层的精细抠图流程移除背景，并最终只输出一张完整合成的透明背景 PNG。第一步，在分析阶段将前景主体拆分为语义独立的组成部分和细节层，识别主体、附属物、发丝/毛发、细小配件、透明或半透明材质、文字/Logo、镂空及复杂边缘；逐层判断哪些像素属于真实主体、哪些属于背景。第二步，对每个主体组成部分分别精细分离背景，保留各层真实的颜色、纹理、透明度、边缘抗锯齿和原始细节，不得因某一层遮挡或与背景颜色接近而误删。第三步，将所有属于主体的图层按原图中的准确位置、尺寸、比例、前后关系和透明度重新叠加合成，恢复为与原图构图一致的单一完整主体；不得把主体拆成多张图片交付，不得保留或输出背景层。清理主体外部的背景残留、孤立像素、漂浮碎片、色边和杂点，但不能误删主体上的真实细小或半透明细节。严格保持主体身份、形状、颜色、比例、纹理、文字、Logo、构图、画布尺寸和位置，不得裁剪、缩放、美化、重设计、添加或臆造内容。最终仅返回一张具有完整透明 Alpha 通道、边缘自然干净的 PNG 图片。";
    const prompt = customPrompt ? `${systemPrompt} 用户补充要求：${customPrompt}` : systemPrompt;
    await chargePoints(session.user.id, taskId, pointsCost, apiModel);
    chargedPoints = pointsCost;

    const imageId = taskId.replace(/^nano_/, "");
    const userDir = path.join(process.env.NOBE_STORAGE_DIR || "/data/nobe-images", session.user.id);
    await mkdir(userDir, { recursive: true });
    sourcePath = path.join(userDir, imageId + "-source" + extensionFor(file));
    await writeFile(sourcePath, Buffer.from(await file.arrayBuffer()), { flag: "wx" });

    let resultUrls: string[] = [];
    if (provider === "bananaapi") {
      const sourcePublicUrl = await saveTemporaryProviderAsset(
        Buffer.from(await file.arrayBuffer()),
        extensionFor(file),
        (process.env.NOBE_PUBLIC_URL || "https://www.nobe.cc"),
        bananaTempLocalPaths,
      );
      const isLayerMode = mode === "layers";
      if (isLayerMode && file.type === "image/webp") throw new ProcessError("BananaAPI 图层拆分暂不接受 WEBP，请先转换为 PNG 或 JPG。", 415);
      let endpoint = isLayerMode
        ? "https://api.bananaapi.io/api/v1/nanobanana/layer-decomposition"
        : "https://api.bananaapi.io/api/v1/nanobanana/generate-3";
      let payload: Record<string, unknown>;
      if (isLayerMode) {
        const layerSelection = form.get("layerSelection") === "manual" ? "manual" : "auto";
        const requestedLayers = Number(form.get("numLayers"));
        const numLayers = requestedLayers >= 3 && requestedLayers <= 6 ? String(requestedLayers) : "auto";
        let layerPrompts: string[] = [];
        const rawLayerPrompts = form.get("layerPrompts");
        if (typeof rawLayerPrompts === "string") {
          try {
            const parsed = JSON.parse(rawLayerPrompts);
            if (Array.isArray(parsed)) layerPrompts = parsed.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean).slice(0, 6);
          } catch { /* ignore invalid optional layer prompt JSON */ }
        }
        if (customPrompt.length > 2000) throw new ProcessError("BananaAPI 图层拆分描述词不能超过 2000 个字符。", 400);
        if (layerPrompts.some((item) => item.length > 500)) throw new ProcessError("每个图层描述不能超过 500 个字符。", 400);
        if (layerSelection === "manual" && (numLayers === "auto" || layerPrompts.length !== Number(numLayers))) {
          throw new ProcessError("手动图层模式需要选择 3–6 层，并为每一层填写描述。", 400);
        }
        payload = {
          imageUrl: sourcePublicUrl,
          prompt: customPrompt || "将原图拆分为背景和独立前景元素，保持各图层原始位置、尺寸和比例，输出可叠加还原的透明 PNG。",
          resolution: imageSize,
          aspectRatio: "auto",
          numLayers: layerSelection === "manual" ? numLayers : "auto",
          ...(layerSelection === "manual" ? { layerPrompts } : {}),
        };
      } else {
        const maskFile = form.get("mask");
        let maskUrl: string | undefined;
        if (maskFile instanceof File && maskFile.size > 0) {
          if (maskFile.type !== "image/png" && maskFile.type !== "image/jpeg") throw new ProcessError("蒙版必须使用 PNG 或 JPG 格式。", 415);
          const maskExtension = maskFile.type === "image/png" ? ".png" : ".jpg";
          maskUrl = await saveTemporaryProviderAsset(
            Buffer.from(await maskFile.arrayBuffer()),
            maskExtension,
            (process.env.NOBE_PUBLIC_URL || "https://www.nobe.cc"),
            bananaTempLocalPaths,
          );
        }
        payload = {
          prompt: maskUrl ? (customPrompt || "仅修改蒙版标记的白色区域，蒙版以外的内容保持原样，保持原图构图和尺寸。") : prompt,
          imageUrls: [sourcePublicUrl],
          resolution: imageSize,
          aspectRatio: "auto",
          background: maskUrl ? "auto" : "transparent",
          outputFormat: "png",
          ...(maskUrl ? { maskUrl } : {}),
        };
      }
      submissionStarted = true;
      const submitResponse = await fetch(endpoint, {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(120000),
        cache: "no-store",
      });
      const submission = await submitResponse.json().catch(() => null) as { code?: number; message?: string; msg?: string; data?: { taskId?: string } } | null;
      if (!submitResponse.ok || !submission?.data?.taskId) {
        const detail = submission?.message || submission?.msg || "BananaAPI 无法创建任务。";
        if (submitResponse.status === 401 || submitResponse.status === 403) throw new ProcessError("BananaAPI 身份验证失败，请检查后台 API Key。", 502);
        throw new ProcessError(detail.slice(0, 400), submitResponse.status >= 400 ? submitResponse.status : 502);
      }
      const requestId = submission.data.taskId;
      providerTaskId = requestId;
      providerAccepted = true;
      await prisma.nanoProcessingTask.upsert({
        where: { userId_localTaskId: { userId: session.user.id, localTaskId: taskId } },
        create: { userId: session.user.id, localTaskId: taskId, providerTaskId: requestId, provider: "bananaapi", status: "processing" },
        update: { providerTaskId: requestId, provider: "bananaapi", status: "processing", error: null },
      });
      const deadline = Date.now() + 390000;
      let completed = false;
      while (Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        const statusResponse = await fetch(`https://api.bananaapi.io/api/v1/nanobanana/record-info?taskId=${encodeURIComponent(requestId)}`, {
          headers: { Authorization: `Bearer ${apiKey}` },
          signal: AbortSignal.timeout(15000),
          cache: "no-store",
        });
        if (!statusResponse.ok) continue;
        const statusBody = await statusResponse.json().catch(() => null) as {
          data?: { successFlag?: number; response?: { resultImageUrl?: string; resultImageUrls?: string[] }; errorMessage?: string; errorCode?: number };
          msg?: string;
          message?: string;
        } | null;
        const taskData = statusBody?.data;
        if (taskData?.successFlag === 1) {
          const responseUrls = taskData.response?.resultImageUrls || (taskData.response?.resultImageUrl ? [taskData.response.resultImageUrl] : []);
          resultUrls = responseUrls.filter((url): url is string => typeof url === "string" && url.startsWith("https://"));
          completed = resultUrls.length > 0;
          if (completed) {
            await prisma.nanoProcessingTask.update({ where: { providerTaskId: requestId }, data: { status: "succeeded", resultUrlsJson: JSON.stringify(resultUrls), error: null } });
            break;
          }
        }
        if (taskData?.successFlag === 2 || taskData?.successFlag === 3) {
          providerFailed = true;
          const detail = taskData.errorMessage || statusBody?.message || statusBody?.msg || "BananaAPI 处理失败";
          await prisma.nanoProcessingTask.update({ where: { providerTaskId: requestId }, data: { status: "failed", error: detail.slice(0, 1000) } });
          throw new ProcessError("BananaAPI 图片处理失败：" + detail.slice(0, 250), 502);
        }
      }
      if (!completed) {
        doNotRefundOnTimeout = true;
        throw new ProcessError("BananaAPI 任务仍在处理中。为避免重复扣费，本次不会自动退还积分；请稍后查看处理记录。", 504);
      }
    } else {
      const imageBuffer = Buffer.from(await file.arrayBuffer());
      const imageBase64 = imageBuffer.toString("base64");
      const mimeType = file.type;
      submissionStarted = true;
      const submitResponse = await fetch("https://grsaiapi.com/v1/api/generate", {
        method: "POST",
        headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "nano-banana-3",
          prompt,
          images: [`data:${mimeType};base64,${imageBase64}`],
          aspectRatio: "auto",
          imageSize,
          replyType: "json",
        }),
        signal: AbortSignal.timeout(120000),
        cache: "no-store",
      });
  
      if (!submitResponse.ok) {
        const detail = await submitResponse.text().catch(() => "");
        console.error("GrsAI Nano Banana 3 submission failed:", submitResponse.status, detail.slice(0, 500));
        if (submitResponse.status === 429) throw new ProcessError("Image service is busy. Please try again shortly.", 429);
        if (submitResponse.status === 401 || submitResponse.status === 403) throw new ProcessError("GrsAI API authentication failed. Please check the API Key in admin settings.", 502);
        if (submitResponse.status === 413) throw new ProcessError("The image is too large for the image service.", 413);
        if (submitResponse.status === 415) throw new ProcessError("GrsAI only accepts JPEG, PNG and WEBP images.", 415);
        throw new ProcessError("Nano Banana 3 could not start processing. Your point will be refunded.", 502);
      }
  
      const submission = await submitResponse.json().catch(() => null) as {
        id?: string;
        status?: string;
        results?: ({ url?: string } | string)[];
        error?: string | { message?: string };
      } | null;
      if (submission?.id) {
        providerTaskId = submission.id;
        providerAccepted = true;
        await prisma.nanoProcessingTask.upsert({
          where: { userId_localTaskId: { userId: session.user.id, localTaskId: taskId } },
          create: { userId: session.user.id, localTaskId: taskId, providerTaskId: submission.id, status: submission.status || "processing" },
          update: { providerTaskId: submission.id, status: submission.status || "processing", error: null },
        });
      }
      resultUrls = (submission?.results || []).map((item) => typeof item === "string" ? item : item?.url).filter((url): url is string => typeof url === "string");
  
      if (resultUrls.length === 0 && submission?.id) {
        const requestId = submission.id;
        const deadline = Date.now() + 390000;
        let completed = false;
  
        while (Date.now() < deadline) {
          await new Promise((resolve) => setTimeout(resolve, 1500));
          const statusResponse = await fetch(
            `https://grsaiapi.com/v1/api/result?id=${encodeURIComponent(requestId)}`,
            {
              method: "GET",
              headers: { "Authorization": `Bearer ${apiKey}` },
              signal: AbortSignal.timeout(15000),
              cache: "no-store",
            },
          );
  
          if (!statusResponse.ok) {
            const detail = await statusResponse.text().catch(() => "");
            console.error("GrsAI Nano Banana 3 status check failed:", statusResponse.status, detail.slice(0, 300));
            throw new ProcessError("Unable to check Nano Banana 3 processing status. Your point will be refunded.", 502);
          }
  
          const status = await statusResponse.json().catch(() => null) as {
            status?: string;
            results?: ({ url?: string } | string)[];
            error?: string | { message?: string };
          } | null;
  
          if (status?.status === "succeeded") {
            resultUrls = (status.results || []).map((item) => typeof item === "string" ? item : item?.url).filter((url): url is string => typeof url === "string");
            completed = true;
            await prisma.nanoProcessingTask.update({ where: { providerTaskId: requestId }, data: { status: "succeeded", resultUrlsJson: JSON.stringify(resultUrls), error: null } });
            break;
          }
          if (["failed", "error", "cancelled"].includes((status?.status || "").toLowerCase())) {
            const detail = typeof status?.error === "string" ? status.error : status?.error?.message;
            providerFailed = true;
            await prisma.nanoProcessingTask.update({ where: { providerTaskId: requestId }, data: { status: "failed", error: typeof detail === "string" ? detail.slice(0, 1000) : status?.status } });
            console.error("GrsAI Nano Banana 3 job failed:", requestId, detail || status?.status);
            throw new ProcessError("Nano Banana 3 could not process this image. Your point will be refunded.", 502);
          }
        }
  
        if (!completed) {
          doNotRefundOnTimeout = true;
          throw new ProcessError("Nano Banana 3 仍在处理中，等待时间较长。为避免重复扣费，本次不会自动退还积分；请稍后查看处理记录或联系管理员核查任务状态。", 504);
        }
      }
  
  
    }
    if (resultUrls.length === 0 || resultUrls.length > 20 || resultUrls.some((url) => !url.startsWith("https://"))) {
      throw new ProcessError(provider === "bananaapi" ? "BananaAPI returned an invalid or empty image result." : "GrsAI returned an invalid or empty image result.", 502);
    }

    let cleanupApplied = false;
    const cleanupCost = Math.max(0, pointSettings?.nanoHybridCleanupPointsCost ?? 1);
    if (provider === "grsai" && mode === "background" && hybridCleanupRequested && pointSettings?.nanoHybridCleanupEnabled && resultUrls[0]) {
      const cleanupTaskId = taskId + "_cleanup";
      let cleanupCharged = false;
      try {
        if (cleanupCost > 0) {
          await chargePoints(session.user.id, cleanupTaskId, cleanupCost, "gpt_image_2_6_sunburst");
          cleanupCharged = true;
        }
        const firstPassResponse = await fetch(resultUrls[0], { signal: AbortSignal.timeout(30000), cache: "no-store" });
        if (!firstPassResponse.ok) throw new Error("无法下载 Nano Banana 3 的初次抠图结果。");
        const firstPassBytes = Buffer.from(await firstPassResponse.arrayBuffer());
        const originalBytes = sourcePath ? await readFile(sourcePath) : Buffer.from(await file.arrayBuffer());
        const submittedNanoPrompt = form.get("nanoPrompt");
        const nanoPrompt = typeof submittedNanoPrompt === "string" ? submittedNanoPrompt.trim().slice(0, 4000) : "";
        const cleanedUrl = await runGrsaiHybridCleanup(firstPassBytes, originalBytes, apiKey, hybridCleanupLevel, hybridCleanupPrompt, nanoPrompt);
        resultUrls[0] = cleanedUrl;
        cleanupApplied = true;
      } catch (cleanupError) {
        console.warn("Hybrid cutout cleanup failed; keeping Nano Banana 3 result:", cleanupError);
        if (cleanupCharged) {
          try {
            await refundPoints(session.user.id, cleanupTaskId, cleanupCost, "gpt_image_2_6_sunburst");
          } catch (refundError) {
            console.error("Failed to refund hybrid cleanup points:", refundError);
          }
        }
      }
    }

    for (let index = 0; index < resultUrls.length; index++) {
      const resultUrl = resultUrls[index];
      if (!resultUrl) throw new ProcessError("GrsAI returned an invalid image URL.", 502);
      const resultResponse = await fetch(resultUrl, { signal: AbortSignal.timeout(30000), cache: "no-store" });
      if (!resultResponse.ok) throw new ProcessError("Unable to download a processed image layer from the image provider.", 502);
      const result = Buffer.from(await resultResponse.arrayBuffer());
      const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
      const isResultPng = result.length >= 8 && result.subarray(0, 8).equals(pngSignature);
      const isResultJpeg = result[0] === 0xff && result[1] === 0xd8 && result[2] === 0xff;
      const isResultWebp = result.length >= 12 && result.toString("ascii", 0, 4) === "RIFF" && result.toString("ascii", 8, 12) === "WEBP";
      if (!isResultPng && !isResultJpeg && !isResultWebp) throw new ProcessError("GrsAI returned an invalid image layer.", 502);
      const extension = isResultPng ? ".png" : isResultWebp ? ".webp" : ".jpg";
      const filename = index === 0 ? `${imageId}-result${extension}` : `${imageId}-layer-${index}${extension}`;
      const outputPath = path.join(userDir, filename);
      await writeFile(outputPath, result, { flag: "wx" });
      resultPaths.push(outputPath);
    }

    let sourceStorageKey: string | null = null;
    let resultStorageKey: string | null = null;
    const layerStorageKeys: string[] = [];
    const ossConfig = await getOssConfig();
    if (ossConfig) {
      sourceStorageKey = buildOssImageKey(session.user.id, imageId, "source" + extensionFor(file), ossConfig.pathPrefix);
      resultStorageKey = buildOssImageKey(session.user.id, imageId, "result" + path.extname(resultPaths[0] || ".png"), ossConfig.pathPrefix);
      await uploadOssObject(sourceStorageKey, Buffer.from(await file.arrayBuffer()), file.type || "application/octet-stream");
      for (let index = 0; index < resultPaths.length; index++) {
        const outputPath = resultPaths[index];
        if (!outputPath) continue;
        const bytes = await readFile(outputPath);
        const ext = path.extname(outputPath);
        const key = index === 0 ? resultStorageKey : buildOssImageKey(session.user.id, imageId, "layer-" + index + ext, ossConfig.pathPrefix);
        await uploadOssObject(key, bytes, ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg");
        if (index > 0) layerStorageKeys.push(key);
      }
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
          layerStorageKeysJson: layerStorageKeys.length ? JSON.stringify(layerStorageKeys) : null,
        },
      });
      await rewardReferralAfterFirstSuccessfulProcess(tx, session.user.id);
      return savedImage;
    });

    if (provider === "bananaapi") await Promise.all(bananaTempLocalPaths.map((filePath) => unlink(filePath).catch((error) => console.warn("Unable to remove temporary BananaAPI upload:", error))));

    if (ossConfig) {
      if (sourcePath) await unlink(sourcePath).catch(() => undefined);
      await Promise.all(resultPaths.map((filePath) => unlink(filePath).catch(() => undefined)));
      sourcePath = undefined; resultPaths.length = 0;
    }
    if (providerTaskId) await prisma.nanoProcessingTask.update({ where: { providerTaskId }, data: { status: "saved", resultUrlsJson: JSON.stringify(resultUrls) } });
    return NextResponse.json({
      image: {
        id: image.id,
        originalName: image.originalName,
        sourceUrl: image.sourceUrl,
        resultUrl: image.resultUrl,
        createdAt: image.createdAt,
        expiresAt: getImageExpiresAt(image.createdAt).toISOString(),
        mode,
        cleanupApplied,
        layers: resultUrls.map((_, index) => ({ url: index === 0 ? `/api/images/${imageId}?variant=result` : `/api/images/${imageId}?variant=layer&index=${index}`, label: provider === "bananaapi" && mode === "layers" && index === 0 ? "背景层" : `图层 ${index + 1}` })),
      },
    });
  } catch (error) {
    const ambiguousSubmissionTimeout = submissionStarted && !providerAccepted && error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    if (ambiguousSubmissionTimeout) doNotRefundOnTimeout = true;
    if (sourcePath && !ambiguousSubmissionTimeout) await unlink(sourcePath).catch(() => undefined);
    if ((!providerAccepted || providerFailed) && !ambiguousSubmissionTimeout) await Promise.all(bananaTempLocalPaths.map((filePath) => unlink(filePath).catch(() => undefined)));
    await Promise.all(resultPaths.map((filePath) => unlink(filePath).catch(() => undefined)));
    if (chargedPoints > 0 && taskId && !doNotRefundOnTimeout && (!providerAccepted || providerFailed)) {
      try {
        await refundPoints(session.user.id, taskId, chargedPoints, apiModel);
      } catch (refundError) {
        console.error("Failed to refund Nano Banana 3 processing point:", refundError);
      }
    }
    console.error("Nano Banana 3 processing request failed:", error);
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "This processing task has already been submitted." }, { status: 409 });
    }
    if (error instanceof ProcessError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    const message = providerAccepted
      ? `${provider === "bananaapi" ? "BananaAPI" : "GrsAI"} 已接收任务，但暂时无法完成结果保存。积分不会自动退还，请稍后查询任务状态。`
      : ambiguousSubmissionTimeout
        ? "连接图像服务超时，暂时无法确认服务商是否已接收任务。为避免重复扣费，本次不会自动退还积分，请稍后查看处理记录或联系管理员核查。"
        : "图片处理暂时失败，本次积分已退还，请稍后重试。";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
