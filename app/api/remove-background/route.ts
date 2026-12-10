import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
const MAX_BYTES = Number(process.env.MAX_UPLOAD_MB || 20) * 1024 * 1024;
const allowed = new Set(["image/png", "image/jpeg", "image/webp"]);

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "请先登录后再使用工作台。" }, { status: 401 });

  const account = await prisma.user.findUnique({ where: { id: session.user.id }, select: { credits: true } });
  if (!account || account.credits < 1) return NextResponse.json({ error: "积分不足，请先获取积分。" }, { status: 402 });

  const key = process.env.PHOTOROOM_API_KEY;
  if (!key) return NextResponse.json({ error: "抠图服务尚未配置，请联系管理员。" }, { status: 503 });
  try {
    const form = await request.formData();
    const file = form.get("image");
    if (!(file instanceof File)) return NextResponse.json({ error: "请选择一张图片。" }, { status: 400 });
    if (!allowed.has(file.type)) return NextResponse.json({ error: "仅支持 PNG、JPG、WebP。" }, { status: 415 });
    if (file.size <= 0 || file.size > MAX_BYTES) return NextResponse.json({ error: "图片为空或超过大小限制。" }, { status: 413 });

    const upstream = new FormData();
    upstream.append("image_file", file, file.name);
    upstream.append("format", "png");
    // Request the segmentation alpha channel separately so the browser can
    // composite it over the untouched original RGB pixels.
    upstream.append("channels", "alpha");
    const response = await fetch(process.env.PHOTOROOM_API_URL || "https://sdk.photoroom.com/v1/segment", {
      method: "POST",
      headers: { "x-api-key": key },
      body: upstream,
      cache: "no-store",
      signal: AbortSignal.timeout(90000)
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error("Photoroom API error", response.status, detail.slice(0, 500));
      return NextResponse.json({ error: response.status === 429 ? "服务繁忙，请稍后再试。" : "图片处理失败，请稍后重试。" }, { status: 502 });
    }
    const output = await response.arrayBuffer();
    if (!output.byteLength) return NextResponse.json({ error: "抠图服务返回了空文件。" }, { status: 502 });

    const jobId = `job_${crypto.randomUUID()}`;
    try {
      await prisma.$transaction(async (tx) => {
        const debit = await tx.user.updateMany({
          where: { id: session.user.id, credits: { gte: 1 } },
          data: { credits: { decrement: 1 } },
        });
        if (debit.count !== 1) throw new Error("INSUFFICIENT_CREDITS");
        await tx.creditTransaction.create({
          data: {
            userId: session.user.id,
            amount: -1,
            type: "background_removal",
            description: "AI 背景移除",
            idempotencyKey: `remove:${jobId}`,
          },
        });
        await tx.removalJob.create({
          data: {
            id: jobId,
            userId: session.user.id,
            originalName: file.name.slice(0, 255),
            originalPath: "temporary-response",
            resultPath: "temporary-response",
            mimeType: file.type,
            status: "completed",
            provider: "photoroom",
          },
        });
      });
    } catch (error) {
      if (error instanceof Error && error.message === "INSUFFICIENT_CREDITS") {
        return NextResponse.json({ error: "积分不足，请刷新后重试。" }, { status: 402 });
      }
      throw error;
    }

    return new NextResponse(output, { headers: { "Content-Type": "image/png", "Content-Disposition": 'attachment; filename="nobe-transparent.png"', "Cache-Control": "no-store", "X-Nobe-Credits-Remaining": String(account.credits - 1) } });
  } catch (error) {
    console.error("remove-background failed", error);
    return NextResponse.json({ error: error instanceof Error && error.name === "TimeoutError" ? "处理超时，请稍后重试。" : "服务器处理失败。" }, { status: 500 });
  }
}
