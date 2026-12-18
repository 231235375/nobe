import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getGrsAIApiKey } from "@/lib/grsai";
import { getBananaApiKey } from "@/lib/bananaapi";
import { mkdir, writeFile, readFile, readdir, unlink } from "node:fs/promises";
import path from "node:path";
import { getImageExpiresAt } from "@/lib/image-retention";
import { getOssConfig, uploadOssObject, buildOssImageKey, deleteOssObject } from "@/lib/oss";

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
    select: { id: true, localTaskId: true, providerTaskId: true, provider: true, status: true, resultUrlsJson: true, error: true, createdAt: true, updatedAt: true },
  });
  if (!task) return NextResponse.json({ error: "未找到该任务。" }, { status: 404 });
  if (["saved", "failed"].includes(task.status)) {
    return NextResponse.json({ task: { ...task, resultUrls: task.resultUrlsJson ? JSON.parse(task.resultUrlsJson) : [] } });
  }

  const provider = task.provider === "bananaapi" ? "bananaapi" : "grsai";
  const apiKey = provider === "bananaapi" ? await getBananaApiKey() : await getGrsAIApiKey();
  if (!apiKey) return NextResponse.json({ error: provider === "bananaapi" ? "BananaAPI API 尚未配置。" : "GrsAI API 尚未配置。" }, { status: 503 });

  try {
    let result: { status?: string; results?: ({ url?: string } | string)[]; error?: string | { message?: string } };
    if (provider === "bananaapi") {
      const response = await fetch(`https://api.bananaapi.io/api/v1/nanobanana/record-info?taskId=${encodeURIComponent(task.providerTaskId)}`, {
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(15000),
        cache: "no-store",
      });
      if (!response.ok) return NextResponse.json({ task: { ...task, resultUrls: [] }, warning: "暂时无法连接 BananaAPI，任务记录和积分状态保持不变。" });
      const body = await response.json() as { data?: { successFlag?: number; response?: { resultImageUrl?: string; resultImageUrls?: string[] }; errorMessage?: string } };
      const data = body.data;
      result = {
        status: data?.successFlag === 1 ? "succeeded" : data?.successFlag === 2 || data?.successFlag === 3 ? "failed" : "processing",
        results: data?.response?.resultImageUrls || (data?.response?.resultImageUrl ? [data.response.resultImageUrl] : []),
        error: data?.errorMessage,
      };
    } else {
      const response = await fetch(`https://grsaiapi.com/v1/api/result?id=${encodeURIComponent(task.providerTaskId)}`, {
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(15000),
        cache: "no-store",
      });
      if (!response.ok) return NextResponse.json({ task: { ...task, resultUrls: [] }, warning: "暂时无法连接 GrsAI，任务记录和积分状态保持不变。" });
      result = await response.json() as typeof result;
    }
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
        const sourceNames = await readdir(userDir);
        const sourceName = sourceNames.find((name) => name.startsWith(imageId + "-source."));
        const hasSource = !!sourceName;
        const resultUrl = `/api/images/${imageId}?variant=result`;
        let sourceStorageKey: string | null = null;
        let resultStorageKey: string | null = null;
        const layerStorageKeys: string[] = [];
        const ossConfig = await getOssConfig();
        if (ossConfig) {
          if (sourceName) {
            sourceStorageKey = buildOssImageKey(session.user.id, imageId, sourceName.slice(imageId.length + 1), ossConfig.pathPrefix);
            const sourceExt = path.extname(sourceName).toLowerCase();
            const sourceContentType = sourceExt === ".png" ? "image/png" : sourceExt === ".webp" ? "image/webp" : sourceExt === ".heic" ? "image/heic" : "image/jpeg";
            await uploadOssObject(sourceStorageKey, await readFile(path.join(userDir, sourceName)), sourceContentType);
          }
          for (let index = 0; index < savedPaths.length; index++) {
            const output = savedPaths[index];
            if (!output) continue;
            const ext = path.extname(output);
            const key = index === 0
              ? buildOssImageKey(session.user.id, imageId, "result" + ext, ossConfig.pathPrefix)
              : buildOssImageKey(session.user.id, imageId, "layer-" + index + ext, ossConfig.pathPrefix);
            await uploadOssObject(key, await readFile(output), ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg");
            if (index === 0) resultStorageKey = key;
            else layerStorageKeys.push(key);
          }
        }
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
            sourceStorageKey,
            resultStorageKey,
            layerStorageKeysJson: layerStorageKeys.length ? JSON.stringify(layerStorageKeys) : null,
          },
          update: {},
        });
        if (ossConfig) {
          await Promise.all([...savedPaths, ...(sourceName ? [path.join(userDir, sourceName)] : [])].map((filePath) => unlink(filePath).catch(() => undefined)));
        }
        if (provider === "bananaapi" && ossConfig) {
          const temporarySourceKey = buildOssImageKey(session.user.id, imageId, "banana-source" + (sourceName ? path.extname(sourceName) : ".png"), ossConfig.pathPrefix);
          const temporaryMaskKey = buildOssImageKey(session.user.id, imageId, "banana-mask.png", ossConfig.pathPrefix);
          await Promise.all([deleteOssObject(temporarySourceKey).catch(() => undefined), deleteOssObject(temporaryMaskKey).catch(() => undefined)]);
        }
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
