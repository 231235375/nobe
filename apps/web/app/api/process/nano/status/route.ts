import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getGrsAIApiKey } from "@/lib/grsai";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { getImageExpiresAt } from "@/lib/image-retention";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const localTaskId = request.nextUrl.searchParams.get("taskId");
  if (!localTaskId || localTaskId.length > 140) {
    return NextResponse.json({ error: "缺少有效的任务 ID。" }, { status: 400 });
  }

  const task = await prisma.nanoProcessingTask.findUnique({
    where: { userId_localTaskId: { userId: session.user.id, localTaskId } },
    select: { id: true, localTaskId: true, providerTaskId: true, status: true, resultUrlsJson: true, error: true, createdAt: true, updatedAt: true },
  });
  if (!task) return NextResponse.json({ error: "未找到该任务。" }, { status: 404 });
  if (["succeeded", "saved", "failed"].includes(task.status)) {
    return NextResponse.json({ task: { ...task, resultUrls: task.resultUrlsJson ? JSON.parse(task.resultUrlsJson) : [] } });
  }

  const apiKey = await getGrsAIApiKey();
  if (!apiKey) return NextResponse.json({ error: "GrsAI API 尚未配置。" }, { status: 503 });

  try {
    const response = await fetch(`https://grsaiapi.com/v1/api/result?id=${encodeURIComponent(task.providerTaskId)}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
    if (!response.ok) {
      return NextResponse.json({ task: { ...task, resultUrls: [] }, warning: "暂时无法连接 GrsAI，任务记录和积分状态保持不变。" }, { status: 200 });
    }
    const result = await response.json() as {
      status?: string;
      results?: ({ url?: string } | string)[];
      error?: string | { message?: string };
    };
    const status = (result.status || "processing").toLowerCase();
    const resultUrls = (result.results || []).map((item) => typeof item === "string" ? item : item?.url).filter((url): url is string => typeof url === "string" && url.startsWith("https://"));
    const failed = ["failed", "error", "cancelled"].includes(status);
    const completed = status === "succeeded" && resultUrls.length > 0;
    if (completed) {
      const imageId = task.localTaskId.replace(/^nano_/, "");
      const userDir = path.join(process.env.NOBE_STORAGE_DIR || "/data/nobe-images", session.user.id);
      await mkdir(userDir, { recursive: true });
      const savedPaths: string[] = [];
      try {
        for (let index = 0; index < resultUrls.length; index++) {
          const url = resultUrls[index];
          if (!url) throw new Error("GrsAI result URL missing");
          const imageResponse = await fetch(url, { signal: AbortSignal.timeout(30000), cache: "no-store" });
          if (!imageResponse.ok) throw new Error("Unable to download GrsAI result");
          const buffer = Buffer.from(await imageResponse.arrayBuffer());
          const png = buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
          const jpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
          const webp = buffer.length >= 12 && buffer.toString("ascii",0,4) === "RIFF" && buffer.toString("ascii",8,12) === "WEBP";
          if (!png && !jpeg && !webp) throw new Error("GrsAI returned an unsupported image format");
          const ext = png ? ".png" : webp ? ".webp" : ".jpg";
          const output = path.join(userDir, index === 0 ? `${imageId}-result${ext}` : `${imageId}-layer-${index}${ext}`);
          await writeFile(output, buffer, { flag: "wx" }).catch(async (error: NodeJS.ErrnoException) => {
            if (error.code !== "EEXIST") throw error;
          });
          savedPaths.push(output);
        }
        const sourceNames = await import("node:fs/promises").then(({ readdir }) => readdir(userDir));
        const hasSource = sourceNames.some((name) => name.startsWith(`${imageId}-source.`));
        const resultUrl = `/api/images/${imageId}?variant=result`;
        await prisma.processedImage.upsert({
          where: { userId_taskId: { userId: session.user.id, taskId: task.localTaskId } },
          create: {
            id: imageId,
            taskId: task.localTaskId,
            apiModel: "nano_banana_3",
            userId: session.user.id,
            originalName: "Nano Banana 3",
            sourceUrl: hasSource ? `/api/images/${imageId}?variant=source` : resultUrl,
            resultUrl,
          },
          update: {},
        });
        const updated = await prisma.nanoProcessingTask.update({
          where: { id: task.id },
          data: { status: "saved", resultUrlsJson: JSON.stringify(resultUrls), error: null },
          select: { id: true, localTaskId: true, providerTaskId: true, status: true, resultUrlsJson: true, error: true, createdAt: true, updatedAt: true },
        });
        return NextResponse.json({ task: { ...updated, resultUrls: updated.resultUrlsJson ? JSON.parse(updated.resultUrlsJson) : [], historySaved: true } });
      } catch (saveError) {
        console.error("Failed to persist recovered Nano result:", saveError);
        return NextResponse.json({ task: { ...task, status: "succeeded", resultUrls, historySaved: false }, warning: "任务已完成，但结果保存暂时失败；请稍后重试查询。" });
      }
    }
    const updated = await prisma.nanoProcessingTask.update({
      where: { id: task.id },
      data: {
        status: failed ? "failed" : "processing",
        error: failed ? (typeof result.error === "string" ? result.error : result.error?.message || status).slice(0, 1000) : null,
      },
      select: { id: true, localTaskId: true, providerTaskId: true, status: true, resultUrlsJson: true, error: true, createdAt: true, updatedAt: true },
    });
    return NextResponse.json({ task: { ...updated, resultUrls: updated.resultUrlsJson ? JSON.parse(updated.resultUrlsJson) : [] } });
  } catch (error) {
    console.error("Nano task status lookup failed:", error);
    return NextResponse.json({ task: { ...task, resultUrls: [] }, warning: "查询暂时失败，任务记录和积分状态保持不变。" });
  }
}
