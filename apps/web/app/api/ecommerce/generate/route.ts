import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile, readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getGrsAIApiKey } from "@/lib/grsai";

export const runtime = "nodejs";
export const maxDuration = 60;

class EcommerceError extends Error {
  constructor(message: string, public status = 500) { super(message); }
}

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
function extensionFor(type: string) {
  return type === "image/png" ? ".png" : type === "image/webp" ? ".webp" : ".jpg";
}
function dataUrl(file: File, bytes: Buffer) {
  return `data:${file.type};base64,${bytes.toString("base64")}`;
}
async function refundPoints(userId: string, localTaskId: string, amount: number, model: string) {
  if (amount <= 0) return;
  await prisma.$transaction(async (tx) => {
    const key = `refund:ecommerce:${userId}:${localTaskId}`;
    if (await tx.pointsTransaction.findUnique({ where: { transactionKey: key } })) return;
    await tx.pointsAccount.upsert({ where: { userId }, create: { userId, balance: amount }, update: { balance: { increment: amount } } });
    await tx.pointsTransaction.create({
      data: { userId, amount, type: "processing_refund", apiModel: model, description: "电商创作失败退款", transactionKey: key },
    });
  });
}

function buildPrompt(tool: string, prompt: string, productName: string, modelChoice: string, scenes: string[]) {
  const product = productName ? `商品名称：${productName}。` : "";
  const custom = prompt ? `用户补充要求：${prompt}。` : "";
  if (tool === "tryon") {
    const model = modelChoice === "male" ? "成年男性模特" : modelChoice === "custom" ? "严格参考上传的模特照片" : "成年女性模特";
    const sceneText = scenes.length ? scenes.join("、") : "高级简约摄影棚";
    return `你是一位资深电商视觉摄影师。请根据上传的服装参考图片，制作真实、高品质的电商模特穿戴展示图。模特：${model}；拍摄场景：${sceneText}。${product}准确还原服装的版型、颜色、面料纹理、印花、纽扣和细节，不得擅自改变商品设计。自然人体比例、真实布料褶皱、专业商业摄影布光，画面干净高级，商品清晰突出。不要添加水印或无关文字。${custom}`;
  }
  if (tool === "suite") return `制作一张专业电商商品套图素材。围绕上传商品，突出真实外观、材质、功能卖点与使用场景，构图清晰、光线专业、视觉高级，适合电商商品主图和场景展示。保持商品外观、颜色、结构与参考图一致，不添加虚构品牌标识或水印。${product}${custom}`;
  if (tool === "aplus") return `制作一张高品质电商商品详情页视觉图。以清晰的信息层级展示商品核心卖点、材质细节、使用价值和场景氛围，采用统一的商业视觉风格，排版整洁易读，避免乱码文字。商品外观必须忠实于参考图。${product}${custom}`;
  return `参考上传图片的构图、光影、色彩氛围和视觉风格，为参考商品重新创作一张原创电商图片。保留商品本身的外观、颜色、结构和关键细节，不复制原图中的品牌水印或无关文字。画面具有商业摄影质感。${product}${custom}`;
}

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "请先登录。" }, { status: 401 });

  const form = await request.formData();
  const model = String(form.get("model") || "");
  const tool = String(form.get("tool") || "");
  const outputCount = Number(form.get("outputCount") || 1);
  const promptText = String(form.get("prompt") || "").trim();
  const productName = String(form.get("productName") || "").trim().slice(0, 100);
  const modelChoice = String(form.get("modelChoice") || "female");
  const scenes = String(form.get("scenes") || "").split(",").filter(Boolean).slice(0, 6);
  if (!["gpt-image-2.6", "nano-banana-3"].includes(model)) return NextResponse.json({ error: "请选择有效的生成模型。" }, { status: 400 });
  if (!["tryon", "suite", "aplus", "replica"].includes(tool)) return NextResponse.json({ error: "请选择有效的创作类型。" }, { status: 400 });
  if (![1, 2, 4, 6].includes(outputCount)) return NextResponse.json({ error: "生成数量无效。" }, { status: 400 });
  if (promptText.length > 1500) return NextResponse.json({ error: "创作要求最多 1500 个字符。" }, { status: 400 });

  const files = form.getAll("images").filter((item): item is File => item instanceof File);
  if (files.length < 1 || files.length > 6) return NextResponse.json({ error: "请上传 1–6 张参考图片。" }, { status: 400 });
  if (files.some((file) => !allowedTypes.has(file.type) || file.size <= 0 || file.size > 20 * 1024 * 1024)) {
    return NextResponse.json({ error: "每张参考图片必须是 20MB 以内的 JPG、PNG 或 WebP 图片。" }, { status: 415 });
  }
  if (files.reduce((total, file) => total + file.size, 0) > 50 * 1024 * 1024) {
    return NextResponse.json({ error: "参考图片总大小不能超过 50MB。" }, { status: 413 });
  }
  const imageBytes = await Promise.all(files.map(async (file) => Buffer.from(await file.arrayBuffer())));
  for (let index = 0; index < files.length; index++) {
    const file = files[index]!;
    const bytes = imageBytes[index]!;
    const png = bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
    const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const webp = bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
    if (!(file.type === "image/png" && png) && !(file.type === "image/jpeg" && jpeg) && !(file.type === "image/webp" && webp)) {
      return NextResponse.json({ error: "上传文件内容与图片格式不匹配，请重新选择图片。" }, { status: 415 });
    }
  }

  const settings = await prisma.siteSetting.findUnique({
    where: { id: "global" },
    select: { ecommerceGptEnabled: true, ecommerceGptPointsCost: true, ecommerceNanoEnabled: true, ecommerceNanoPointsCost: true },
  });
  const enabled = model === "gpt-image-2.6" ? settings?.ecommerceGptEnabled : settings?.ecommerceNanoEnabled;
  if (!enabled) return NextResponse.json({ error: "所选生图模型暂未开放，请联系管理员。" }, { status: 403 });
  const apiKey = await getGrsAIApiKey();
  if (!apiKey) return NextResponse.json({ error: "GrsAI 服务尚未配置，请联系管理员。" }, { status: 503 });

  const pointsPerImage = model === "gpt-image-2.6" ? settings?.ecommerceGptPointsCost ?? 5 : settings?.ecommerceNanoPointsCost ?? 5;
  const totalCost = pointsPerImage * outputCount;
  const taskIds = Array.from({ length: outputCount }, () => randomUUID());
  const apiModel = model.replaceAll("-", "_").replaceAll(".", "_");
  try {
    if (totalCost > 0) {
      await prisma.$transaction(async (tx) => {
        await tx.pointsAccount.upsert({ where: { userId: session.user.id }, create: { userId: session.user.id, balance: 0 }, update: {} });
        const account = await tx.pointsAccount.updateMany({
          where: { userId: session.user.id, balance: { gte: totalCost } },
          data: { balance: { decrement: totalCost } },
        });
        if (account.count !== 1) throw new EcommerceError("积分不足，请充值后再试。", 402);
        await tx.pointsTransaction.createMany({
          data: taskIds.map((localTaskId) => ({
            userId: session.user.id, amount: -pointsPerImage, type: "ecommerce_generation", apiModel,
            description: "AI 电商创作", transactionKey: `ecommerce:${session.user.id}:${localTaskId}`,
          })),
        });
      });
    }
  } catch (error) {
    if (error instanceof EcommerceError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("Ecommerce points charge failed:", error);
    return NextResponse.json({ error: "积分扣除失败，请稍后重试。" }, { status: 500 });
  }

  const imageData = imageBytes.map((bytes, index) => dataUrl(files[index]!, bytes));
  const creativePrompt = buildPrompt(tool, promptText, productName, modelChoice, scenes);
  const userDir = path.join(process.env.NOBE_STORAGE_DIR || "/data/nobe-images", session.user.id);
  await mkdir(userDir, { recursive: true });
  const tasks: { taskId: string; status: string }[] = [];
  const errors: string[] = [];

  for (const localTaskId of taskIds) {
    const sourcePath = path.join(userDir, localTaskId + "-source" + extensionFor(files[0]!.type));
    let acceptedProviderTaskId: string | null = null;
    try {
      await writeFile(sourcePath, imageBytes[0]!, { flag: "wx" });
      const body = model === "nano-banana-3"
        ? { model, prompt: creativePrompt, images: imageData, aspectRatio: "1:1", imageSize: "1K", replyType: "json" }
        : { model, prompt: creativePrompt, images: imageData, aspectRatio: "1024x1024", quality: "auto", replyType: "json" };
      const response = await fetch("https://grsaiapi.com/v1/api/generate", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(55000),
        cache: "no-store",
      });
      const detail = await response.json().catch(() => null) as { id?: string; status?: string; results?: ({ url?: string } | string)[]; error?: string | { message?: string }; message?: string } | null;
      if (!response.ok || !detail?.id) {
        const message = typeof detail?.error === "string" ? detail.error : detail?.error?.message || detail?.message;
        throw new EcommerceError(message || `GrsAI 提交失败（HTTP ${response.status}）。`, response.status >= 400 && response.status < 500 ? response.status : 502);
      }
      acceptedProviderTaskId = detail.id;
      const immediateUrls = (detail.results || []).map((item) => typeof item === "string" ? item : item?.url).filter((url): url is string => typeof url === "string" && url.startsWith("https://"));
      const status = (detail.status || "processing").toLowerCase();
      await prisma.ecommerceGenerationTask.create({
        data: {
          userId: session.user.id, localTaskId, providerTaskId: detail.id, model, tool,
          status: status === "succeeded" && immediateUrls.length ? "succeeded" : "processing",
          prompt: creativePrompt, originalName: files[0]!.name.slice(0, 255),
          resultUrlsJson: immediateUrls.length ? JSON.stringify(immediateUrls) : null,
          pointsCost: pointsPerImage,
        },
      });
      tasks.push({ taskId: localTaskId, status: status === "succeeded" && immediateUrls.length ? "succeeded" : "processing" });
    } catch (error) {
      await unlink(sourcePath).catch(() => undefined);
      const message = error instanceof Error ? error.message : "提交任务失败。";
      const ambiguousTimeout = error instanceof Error && ["TimeoutError", "AbortError"].includes(error.name);
      if (acceptedProviderTaskId || ambiguousTimeout) {
        const warning = acceptedProviderTaskId
          ? "GrsAI 已接收任务，但 Nobe 暂时无法保存完整任务状态。为避免重复扣费，本次未自动退款，请检查任务记录。"
          : "提交超时，暂时无法确认 GrsAI 是否已接收任务。为避免服务商已扣费而 Nobe 再次退款，本次未自动退还积分，请先核对 GrsAI 任务记录。";
        await prisma.ecommerceGenerationTask.create({
          data: { userId: session.user.id, localTaskId, providerTaskId: acceptedProviderTaskId || "unknown-" + localTaskId, model, tool, status: "unknown", prompt: creativePrompt, originalName: files[0]!.name.slice(0, 255), error: warning, pointsCost: pointsPerImage },
        }).catch((saveError) => console.error("Unable to persist ambiguous ecommerce task:", saveError));
        tasks.push({ taskId: localTaskId, status: "unknown" });
        errors.push(warning);
      } else {
        errors.push(message);
        await refundPoints(session.user.id, localTaskId, pointsPerImage, apiModel).catch((refundError) => console.error("Ecommerce refund failed:", refundError));
      }
    }
  }

  if (!tasks.length) return NextResponse.json({ error: errors[0] || "所有生成任务均提交失败，积分已退还。" }, { status: 502 });
  return NextResponse.json({ tasks, errors, pointsCost: totalCost });
}

export async function GET(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "请先登录。" }, { status: 401 });
  const taskIds = (request.nextUrl.searchParams.get("taskIds") || "").split(",").filter((id) => /^[a-f0-9-]{36}$/i.test(id)).slice(0, 6);
  if (!taskIds.length) return NextResponse.json({ error: "缺少有效的任务编号。" }, { status: 400 });
  const records = await prisma.ecommerceGenerationTask.findMany({ where: { userId: session.user.id, localTaskId: { in: taskIds } }, orderBy: { createdAt: "asc" } });
  const apiKey = await getGrsAIApiKey();
  const tasks = [];

  for (const task of records) {
    if (task.status === "unknown") { tasks.push({ taskId: task.localTaskId, status: "unknown", images: [], error: task.error }); continue; }
    if (task.status === "saved" || task.status === "failed") {
      tasks.push({ taskId: task.localTaskId, status: task.status, images: task.resultUrlsJson ? JSON.parse(task.resultUrlsJson) : [], error: task.error });
      continue;
    }
    try {
      if (!apiKey) throw new Error("GrsAI API Key 暂不可用。");
      let result: { status?: string; results?: ({ url?: string } | string)[]; error?: string | { message?: string } };
      if (task.status === "succeeded" && task.resultUrlsJson) {
        result = { status: "succeeded", results: JSON.parse(task.resultUrlsJson) as string[] };
      } else {
        const response = await fetch(`https://grsaiapi.com/v1/api/result?id=${encodeURIComponent(task.providerTaskId)}`, {
          headers: { Authorization: `Bearer ${apiKey}` }, signal: AbortSignal.timeout(15000), cache: "no-store",
        });
        if (!response.ok) throw new Error(`暂时无法查询生成状态（HTTP ${response.status}）。`);
        result = await response.json() as typeof result;
      }
      const status = (result.status || "processing").toLowerCase();
      const urls = (result.results || []).map((item) => typeof item === "string" ? item : item?.url).filter((url): url is string => typeof url === "string" && url.startsWith("https://"));
      if (status === "succeeded" && !urls.length) {
        const errorMessage = "GrsAI 已完成任务，但没有返回图片结果，已退还本次积分。";
        await prisma.ecommerceGenerationTask.update({ where: { id: task.id }, data: { status: "failed", error: errorMessage } });
        await refundPoints(session.user.id, task.localTaskId, task.pointsCost, task.model.replaceAll("-", "_").replaceAll(".", "_"));
        tasks.push({ taskId: task.localTaskId, status: "failed", images: [], error: errorMessage });
        continue;
      }
      if (status === "succeeded" && urls.length) {
        const userDir = path.join(process.env.NOBE_STORAGE_DIR || "/data/nobe-images", session.user.id);
        const imageId = task.localTaskId;
        const sourceCandidates = await import("node:fs/promises").then(({ readdir }) => readdir(userDir));
        const sourceName = sourceCandidates.find((name) => name.startsWith(imageId + "-source."));
        if (!sourceName) throw new Error("原始参考图片暂时无法读取。");
        const sourceBytes = await readFile(path.join(userDir, sourceName));
        const savedImages = [];
        for (let index = 0; index < urls.length; index++) {
          const url = urls[index]!;
          const imageResponse = await fetch(url, { signal: AbortSignal.timeout(30000), cache: "no-store" });
          if (!imageResponse.ok) throw new Error("生成图片下载失败。");
          const bytes = Buffer.from(await imageResponse.arrayBuffer());
          const png = bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
          const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
          const webp = bytes.length >= 12 && bytes.toString("ascii",0,4) === "RIFF" && bytes.toString("ascii",8,12) === "WEBP";
          if (!png && !jpeg && !webp) throw new Error("GrsAI 返回了不支持的图片格式。");
          const id = index === 0 ? imageId : randomUUID();
          const ext = png ? ".png" : webp ? ".webp" : ".jpg";
          const sourceFile = path.join(userDir, id + "-source" + (sourceName.slice(sourceName.lastIndexOf("."))));
          const resultFile = path.join(userDir, id + "-result" + ext);
          if (index > 0) await writeFile(sourceFile, sourceBytes, { flag: "wx" });
          await writeFile(resultFile, bytes, { flag: "wx" }).catch(async (error: NodeJS.ErrnoException) => { if (error.code !== "EEXIST") throw error; });
          const sourceUrl = `/api/images/${id}?variant=source`;
          const resultUrl = `/api/images/${id}?variant=result`;
          await prisma.processedImage.upsert({
            where: { id },
            create: { id, taskId: `ecommerce_${task.localTaskId}_${index}`, apiModel: task.model.replaceAll("-", "_").replaceAll(".", "_"), userId: session.user.id, originalName: task.originalName, sourceUrl, resultUrl },
            update: {},
          });
          savedImages.push({ id, sourceUrl, resultUrl, originalName: task.originalName });
        }
        await prisma.ecommerceGenerationTask.update({ where: { id: task.id }, data: { status: "saved", resultUrlsJson: JSON.stringify(savedImages), error: null } });
        tasks.push({ taskId: task.localTaskId, status: "saved", images: savedImages });
      } else if (["failed", "error", "cancelled"].includes(status)) {
        const detail = typeof result.error === "string" ? result.error : result.error?.message || "生成失败。";
        await prisma.ecommerceGenerationTask.update({ where: { id: task.id }, data: { status: "failed", error: detail.slice(0, 500) } });
        await refundPoints(session.user.id, task.localTaskId, task.pointsCost, task.model.replaceAll("-", "_").replaceAll(".", "_"));
        tasks.push({ taskId: task.localTaskId, status: "failed", images: [], error: "生成失败，本次积分已退还。" });
      } else {
        tasks.push({ taskId: task.localTaskId, status: "processing", images: [] });
      }
    } catch (error) {
      console.error("Ecommerce task polling failed:", task.localTaskId, error);
      tasks.push({ taskId: task.localTaskId, status: "processing", images: [], warning: "暂时无法查询任务，稍后会自动重试。" });
    }
  }
  return NextResponse.json({ tasks });
}
