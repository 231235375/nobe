import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getMinimaxH3ApiKey } from "@/lib/minimax-h3";

export const runtime = "nodejs";
export const maxDuration = 60;

class VideoError extends Error {
  constructor(message: string, public status = 500) { super(message); }
}

const MAX_IMAGE_SIZE = 20 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function imageExtension(file: File) {
  return file.type === "image/png" ? ".png" : file.type === "image/webp" ? ".webp" : ".jpg";
}

async function saveProviderAsset(bytes: Buffer, extension: string, origin: string) {
  const directory = path.join(process.env.NOBE_STORAGE_DIR || "/data/nobe-images", ".provider-assets");
  await mkdir(directory, { recursive: true });
  const token = randomUUID();
  await writeFile(path.join(directory, token + extension), bytes, { flag: "wx" });
  return new URL("/api/provider-assets/" + token, origin).toString();
}

async function chargePoints(userId: string, taskId: string, amount: number) {
  if (amount <= 0) return;
  await prisma.$transaction(async (tx) => {
    const account = await tx.pointsAccount.updateMany({
      where: { userId, balance: { gte: amount } },
      data: { balance: { decrement: amount } },
    });
    if (account.count !== 1) throw new VideoError("积分不足，请充值后再试。", 402);
    await tx.pointsTransaction.create({
      data: {
        userId, amount: -amount, type: "video_generation", apiModel: "minimax_h3",
        transactionKey: `video:${userId}:${taskId}`,
        description: "图生视频",
      },
    });
  });
}

async function refundPoints(userId: string, taskId: string, amount: number) {
  if (amount <= 0) return;
  await prisma.$transaction(async (tx) => {
    const key = `refund:video:${userId}:${taskId}`;
    const existing = await tx.pointsTransaction.findUnique({ where: { transactionKey: key } });
    if (existing) return;
    await tx.pointsAccount.update({ where: { userId }, data: { balance: { increment: amount } } });
    await tx.pointsTransaction.create({
      data: { userId, amount, type: "processing_refund", apiModel: "minimax_h3", transactionKey: key, description: "图生视频失败退款" },
    });
  });
}

async function saveVideoFile(userId: string, taskId: string, url: string) {
  if (!url.startsWith("https://")) throw new Error("视频服务返回了无效的结果地址。");
  const response = await fetch(url, { signal: AbortSignal.timeout(120000), cache: "no-store" });
  if (!response.ok) throw new Error("视频文件下载失败。");
  const contentLength = Number(response.headers.get("content-length") || 0);
  if (contentLength > 300 * 1024 * 1024) throw new Error("生成的视频文件超过 300MB，无法保存。");
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 12 || bytes.length > 300 * 1024 * 1024 || bytes.toString("ascii", 4, 8) !== "ftyp") {
    throw new Error("视频服务返回的文件格式无效。");
  }
  const directory = path.join(process.env.NOBE_STORAGE_DIR || "/data/nobe-images", ".videos", userId);
  await mkdir(directory, { recursive: true });
  const fileName = taskId + ".mp4";
  await writeFile(path.join(directory, fileName), bytes, { flag: "w" });
  return fileName;
}

async function readProviderResult(providerTaskId: string, apiKey: string) {
  const response = await fetch(`https://grsaiapi.com/v1/api/result?id=${encodeURIComponent(providerTaskId)}`, {
    headers: { Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(20000),
    cache: "no-store",
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new VideoError(response.status === 401 || response.status === 403 ? "视频服务 API Key 验证失败，请联系管理员。" : `暂时无法查询视频任务（HTTP ${response.status}）。`, 502);
  }
  return await response.json() as {
    id?: string;
    status?: string;
    results?: ({ url?: string } | string)[];
    error?: string | { message?: string };
  };
}

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "请先登录。" }, { status: 401 });

  const settings = await prisma.siteSetting.findUnique({
    where: { id: "global" },
    select: { videoApiEnabled: true, videoPointsPerSecond: true },
  });
  if (!settings?.videoApiEnabled) return NextResponse.json({ error: "图生视频功能暂未开放。" }, { status: 403 });
  const apiKey = await getMinimaxH3ApiKey();
  if (!apiKey) return NextResponse.json({ error: "图生视频服务尚未配置，请联系管理员。" }, { status: 503 });

  let taskId = randomUUID();
  let charged = 0;
  try {
    const form = await request.formData();
    const uploadedImages = form.getAll("images").filter((item): item is File => item instanceof File);
    const legacyImage = form.get("image");
    const files = uploadedImages.length ? uploadedImages : legacyImage instanceof File ? [legacyImage] : [];
    const prompt = typeof form.get("prompt") === "string" ? String(form.get("prompt")).trim() : "";
    const resolution = String(form.get("resolution") || "768p");
    const duration = Number(form.get("duration") || 5);
    const aspectRatio = String(form.get("aspectRatio") || "portrait");
    if (files.length < 1 || files.length > 9) throw new VideoError("请上传 1–9 张参考图片。", 400);
    if (files.some((file) => !ALLOWED_TYPES.has(file.type) || file.size <= 0 || file.size > MAX_IMAGE_SIZE)) {
      throw new VideoError("每张参考图片必须是 20MB 以内的 JPG、PNG 或 WebP 图片。", 415);
    }
    if (!prompt || prompt.length > 4000) throw new VideoError("请填写视频描述词（最多 4000 个字符）。", 400);
    if (!["480p", "768p", "1080p"].includes(resolution)) throw new VideoError("请选择有效的视频分辨率。", 400);
    if (!Number.isInteger(duration) || duration < 1 || duration > (resolution === "1080p" ? 10 : 15)) {
      throw new VideoError(resolution === "1080p" ? "1080p 视频时长支持 1–10 秒。" : "视频时长支持 1–15 秒。", 400);
    }
    if (!["portrait", "landscape"].includes(aspectRatio)) throw new VideoError("请选择有效的视频比例。", 400);
    const pointsCost = Math.max(0, settings.videoPointsPerSecond) * duration;
    await chargePoints(session.user.id, taskId, pointsCost);
    charged = pointsCost;

    const origin = request.nextUrl.origin;
    if (!origin.startsWith("https://")) throw new VideoError("网站必须使用 HTTPS 才能提交参考图片。", 503);
    const imageUrls = await Promise.all(files.map(async (file) =>
      saveProviderAsset(Buffer.from(await file.arrayBuffer()), imageExtension(file), origin)
    ));
    const providerResponse = await fetch("https://grsaiapi.com/v1/api/generate", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "minimax-h3",
        prompt,
        images: imageUrls,
        aspectRatio,
        resolution,
        duration,
        promptSkill: true,
        replyType: "json",
      }),
      signal: AbortSignal.timeout(55000),
      cache: "no-store",
    });
    const detail = await providerResponse.json().catch(() => null) as {
      id?: string; status?: string; results?: ({ url?: string } | string)[];
      error?: string | { message?: string }; message?: string;
    } | null;
    if (!providerResponse.ok || !detail?.id) {
      const message = typeof detail?.error === "string" ? detail.error : detail?.error?.message || detail?.message;
      throw new VideoError(providerResponse.status === 401 || providerResponse.status === 403
        ? "视频服务 API Key 验证失败，请联系管理员。"
        : message || "视频任务提交失败，请稍后重试。", providerResponse.status >= 400 && providerResponse.status < 500 ? providerResponse.status : 502);
    }

    const providerTaskId = detail.id;
    const status = (detail.status || "processing").toLowerCase();
    const results = (detail.results || []).map((item) => typeof item === "string" ? item : item?.url).filter((url): url is string => typeof url === "string" && url.startsWith("https://"));
    let fileName: string | null = null;
    if (status === "succeeded" && results[0]) fileName = await saveVideoFile(session.user.id, taskId, results[0]);
    const task = await prisma.videoGenerationTask.create({
      data: {
        id: taskId, userId: session.user.id, providerTaskId,
        status: fileName ? "succeeded" : ["failed", "error"].includes(status) ? "failed" : "processing",
        prompt, originalName: files.map((file) => file.name).join(", ").slice(0, 255), fileName,
        resolution, duration, aspectRatio, pointsCost,
        error: ["failed", "error"].includes(status) ? "视频生成失败。" : null,
      },
      select: { id: true, status: true, resolution: true, duration: true, createdAt: true },
    });
    if (task.status === "failed") await refundPoints(session.user.id, taskId, pointsCost);
    return NextResponse.json({ task: { ...task, videoUrl: fileName ? `/api/video/${task.id}/file` : null } });
  } catch (error) {
    if (charged > 0) await refundPoints(session.user.id, taskId, charged).catch((refundError) => console.error("Video points refund failed:", refundError));
    console.error("Video generation submission failed:", error);
    if (error instanceof VideoError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ error: error instanceof Error && error.name === "TimeoutError" ? "提交视频任务超时，请检查任务记录后再试，避免重复提交。" : "视频任务提交失败，请稍后重试。" }, { status: 502 });
  }
}

export async function GET(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "请先登录。" }, { status: 401 });
  const taskId = request.nextUrl.searchParams.get("taskId") || "";
  if (!/^[a-f0-9-]{36}$/i.test(taskId)) return NextResponse.json({ error: "无效的任务编号。" }, { status: 400 });
  const task = await prisma.videoGenerationTask.findFirst({
    where: { id: taskId, userId: session.user.id },
  });
  if (!task) return NextResponse.json({ error: "未找到视频任务。" }, { status: 404 });
  if (task.status === "succeeded" && task.fileName) {
    return NextResponse.json({ task: { id: task.id, status: task.status, videoUrl: `/api/video/${task.id}/file` } });
  }
  if (task.status === "failed") return NextResponse.json({ task: { id: task.id, status: task.status, error: task.error } });

  try {
    const apiKey = await getMinimaxH3ApiKey();
    if (!apiKey) return NextResponse.json({ error: "视频服务暂不可用，请联系管理员。" }, { status: 503 });
    const result = await readProviderResult(task.providerTaskId, apiKey);
    const status = (result.status || "processing").toLowerCase();
    const urls = (result.results || []).map((item) => typeof item === "string" ? item : item?.url).filter((url): url is string => typeof url === "string" && url.startsWith("https://"));
    if (status === "succeeded" && urls[0]) {
      const fileName = await saveVideoFile(session.user.id, task.id, urls[0]);
      await prisma.videoGenerationTask.update({ where: { id: task.id }, data: { status: "succeeded", fileName, error: null } });
      return NextResponse.json({ task: { id: task.id, status: "succeeded", videoUrl: `/api/video/${task.id}/file` } });
    }
    if (["failed", "error", "cancelled"].includes(status)) {
      await prisma.videoGenerationTask.update({ where: { id: task.id }, data: { status: "failed", error: "视频生成失败，已退还本次消耗的积分。" } });
      await refundPoints(session.user.id, task.id, task.pointsCost);
      return NextResponse.json({ task: { id: task.id, status: "failed", error: "视频生成失败，已退还本次消耗的积分。" } });
    }
    return NextResponse.json({ task: { id: task.id, status: "processing" } });
  } catch (error) {
    console.error("Video task polling failed:", error);
    if (error instanceof VideoError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ task: { id: task.id, status: "processing" }, warning: "暂时无法查询任务，稍后会自动重试。" });
  }
}
