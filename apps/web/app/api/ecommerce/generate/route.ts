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

function buildPrompt(tool: string, prompt: string, productName: string, modelChoice: string, scenes: string[], replicaType = "main", replicaFidelity = "style", replicaRatio = "reference", productImageCount = 0, referenceImageCount = 0, aplusResolution = "1K", aplusRatio = "1:1", replicaResolution = "1K", suiteType = "complete", suiteResolution = "1K", suiteRatio = "1:1", modelProfile = "", tryonResolution = "1K", tryonRatio = "1:1") {
  const product = productName ? `商品名称：${productName}。` : "";
  const custom = prompt ? `用户补充要求：${prompt}。` : "";
  if (tool === "tryon") {
    const model = modelChoice === "custom" ? "严格参考单独上传的真人模特照片，保持人物身份与外观" : modelProfile ? `严格参考预设真人模特照片（${modelProfile}）` : "参考上传的真人模特照片";
    const sceneText = scenes.length ? scenes.join("、") : "高级简约摄影棚";
    return `你是一位资深电商视觉摄影师。请根据上传的服装参考图片，制作真实、高品质的电商模特穿戴展示图。输出清晰度为 ${tryonResolution}，画面比例为 ${tryonRatio}。模特：${model}；拍摄场景：${sceneText}。${product}准确还原服装的版型、颜色、面料纹理、印花、纽扣和细节，不得擅自改变商品设计。自然人体比例、真实布料褶皱、专业商业摄影布光，画面干净高级，商品清晰突出。不要添加水印或无关文字。${custom}`;
  }
  if (tool === "suite") {
    const setTypes: Record<string, string> = { complete: "完整商品套图，覆盖商品主图、场景展示、局部细节和核心卖点", hero: "商品主图套图，突出商品主体、干净背景和清晰识别", scene: "场景展示套图，呈现商品在真实生活环境中的使用方式", detail: "细节卖点套图，突出材质纹理、结构细节和核心功能卖点" };
    const sceneText = scenes.length ? scenes.join("、") : "高级简约商业摄影";
    return `制作一组风格统一的专业电商商品套图。套图类型：${setTypes[suiteType] || setTypes.complete}。输出清晰度为 ${suiteResolution}，画面比例为 ${suiteRatio}。视觉方向：${sceneText}。每张图片应采用不同且互补的镜头、构图或信息重点，形成可连续浏览的商品图片组，而不是重复同一画面。上传的商品原图是唯一商品主体来源，必须保持商品外观、颜色、材质、纹理、结构、图案和细节一致，不得擅自改款或添加不存在的配件。画面具有真实商业摄影质感，背景与光线服务于商品展示，不添加虚构品牌标识、水印或乱码文字。${product}${custom}`;
  }
  if (tool === "aplus") return `制作一张高品质电商商品详情页视觉图。输出清晰度为 ${aplusResolution}，画面比例为 ${aplusRatio}。以清晰的信息层级展示商品核心卖点、材质细节、使用价值和场景氛围，采用统一的商业视觉风格，排版整洁易读，避免乱码文字。商品外观必须忠实于上传的商品原图，不得添加参考图或虚构商品。${product}${custom}`;
  const categories: Record<string, string> = { main: "电商商品主图", detail: "商品详情页视觉", fashion: "服饰电商展示图", poster: "营销海报", social: "社交媒体图文", creative: "创意海报", other: "商业电商视觉" };
  const fidelity = replicaFidelity === "high" ? "尽可能高度还原参考图的构图结构、主体位置、镜头视角、留白、光线方向、色彩关系和视觉层级，但必须将画面中的商品替换为商品原图中的商品。" : "借鉴参考图的整体视觉风格、构图思路、光影氛围和色彩搭配，进行有辨识度的原创设计，不需要逐项照搬布局。";
  const ratio = replicaRatio === "reference" ? "输出画面比例跟随参考图。" : `输出画面比例为 ${replicaRatio}。`;
  const resolution = `输出图片清晰度为 ${replicaResolution}。`;
  return `你是专业电商视觉设计师。当前任务类型：${categories[replicaType] || categories.main}。上传图片顺序和角色非常重要：前 ${productImageCount} 张是【商品原图】，它们是唯一需要呈现的商品主体来源；后 ${referenceImageCount} 张是【爆款参考图】，只用于参考构图、镜头、背景、光影、配色、排版和氛围，绝对不要把参考图里的商品当成最终主体，也不要混合两种商品。${fidelity}${ratio}${resolution}最终画面必须清晰展示商品原图中的商品，忠实保留商品的外形、颜色、材质、纹理、结构、图案和关键细节，不得擅自改款。${product}不要复制参考图中的品牌标识、水印、商标或无关文字；如需文字，仅使用用户明确提供的内容，避免乱码。生成具有真实商业摄影质感、可用于电商平台的高质量原创图片。${custom}`;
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
  const modelChoice = String(form.get("modelChoice") || "preset");
  const modelProfile = String(form.get("presetModelName") || form.get("presetModelProfile") || "").slice(0, 160);
  const modelPhoto = form.get("modelPhoto") instanceof File ? form.get("modelPhoto") as File : null;
  const scenes = String(form.get("scenes") || "").split(",").filter(Boolean).slice(0, 6);
  if (!["gpt-image-2.6", "nano-banana-3"].includes(model)) return NextResponse.json({ error: "请选择有效的生成模型。" }, { status: 400 });
  if (!["tryon", "suite", "aplus", "replica"].includes(tool)) return NextResponse.json({ error: "请选择有效的创作类型。" }, { status: 400 });
  if (![1, 2, 4, 6].includes(outputCount)) return NextResponse.json({ error: "生成数量无效。" }, { status: 400 });
  if (promptText.length > 1500) return NextResponse.json({ error: "创作要求最多 1500 个字符。" }, { status: 400 });

  const isReplica = tool === "replica";
  const productFiles = isReplica ? form.getAll("productImages").filter((item): item is File => item instanceof File) : [];
  const referenceFiles = isReplica ? form.getAll("referenceImages").filter((item): item is File => item instanceof File) : [];
  const files = isReplica ? [...productFiles, ...referenceFiles] : form.getAll("images").filter((item): item is File => item instanceof File);
  if (tool === "tryon" && modelChoice === "custom" && !modelPhoto) return NextResponse.json({ error: "请上传真人模特照片。" }, { status: 400 });
  if (tool === "tryon" && modelPhoto && (!allowedTypes.has(modelPhoto.type) || modelPhoto.size <= 0 || modelPhoto.size > 20 * 1024 * 1024)) return NextResponse.json({ error: "模特照片必须是 20MB 以内的 JPG、PNG 或 WebP 图片。" }, { status: 415 });
  if (isReplica && (productFiles.length < 1 || productFiles.length > 3 || referenceFiles.length < 1 || referenceFiles.length > 5)) return NextResponse.json({ error: "爆款图复刻需要 1–3 张商品原图和 1–5 张参考图。" }, { status: 400 });
  if (!isReplica && (files.length < 1 || files.length > 6)) return NextResponse.json({ error: "请上传 1–6 张参考图片。" }, { status: 400 });
  const tryonResolution = String(form.get("tryonResolution") || "1K");
  const tryonRatio = String(form.get("tryonRatio") || "1:1");
  if (tool === "tryon" && !["1K", "2K"].includes(tryonResolution)) return NextResponse.json({ error: "穿戴服饰分辨率选项无效。" }, { status: 400 });
  if (tool === "tryon" && !["1:1", "4:3", "3:4", "16:9", "9:16", "3:2", "2:3", "21:9"].includes(tryonRatio)) return NextResponse.json({ error: "穿戴服饰图片比例选项无效。" }, { status: 400 });
  const suiteResolution = String(form.get("suiteResolution") || "1K");
  const suiteRatio = String(form.get("suiteRatio") || "1:1");
  const suiteType = String(form.get("suiteType") || "complete");
  if (tool === "suite" && !["1K", "2K"].includes(suiteResolution)) return NextResponse.json({ error: "套图清晰度选项无效。" }, { status: 400 });
  if (tool === "suite" && !["1:1", "4:3", "3:4", "16:9"].includes(suiteRatio)) return NextResponse.json({ error: "套图比例选项无效。" }, { status: 400 });
  if (tool === "suite" && !["complete", "hero", "scene", "detail"].includes(suiteType)) return NextResponse.json({ error: "套图类型无效。" }, { status: 400 });
  const aplusResolution = String(form.get("aplusResolution") || "1K");
  const aplusRatio = String(form.get("aplusRatio") || "1:1");
  if (tool === "aplus" && !["1K", "2K"].includes(aplusResolution)) return NextResponse.json({ error: "图片清晰度选项无效。" }, { status: 400 });
  if (tool === "aplus" && !["1:1", "4:3", "3:4", "16:9"].includes(aplusRatio)) return NextResponse.json({ error: "图片尺寸比例无效。" }, { status: 400 });
  const replicaType = String(form.get("replicaType") || "main");
  const replicaFidelity = String(form.get("replicaFidelity") || "style");
  const replicaRatio = String(form.get("replicaRatio") || "reference");
  const replicaResolution = String(form.get("replicaResolution") || "1K");
  if (isReplica && !["main","detail","fashion","poster","social","creative","other"].includes(replicaType)) return NextResponse.json({ error: "复刻类型无效。" }, { status: 400 });
  if (isReplica && !["style","high"].includes(replicaFidelity)) return NextResponse.json({ error: "复刻程度无效。" }, { status: 400 });
  if (isReplica && !["reference","1:1","3:4","4:5","16:9","9:16"].includes(replicaRatio)) return NextResponse.json({ error: "输出比例无效。" }, { status: 400 });
  if (isReplica && !["1K", "2K"].includes(replicaResolution)) return NextResponse.json({ error: "图片清晰度选项无效。" }, { status: 400 });
  if (files.some((file) => !allowedTypes.has(file.type) || file.size <= 0 || file.size > 20 * 1024 * 1024)) return NextResponse.json({ error: "每张图片必须是 20MB 以内的 JPG、PNG 或 WebP 图片。" }, { status: 415 });
  if (files.reduce((total, file) => total + file.size, 0) > 50 * 1024 * 1024) return NextResponse.json({ error: "所有上传图片总大小不能超过 50MB。" }, { status: 413 });
  const imageBytes = await Promise.all(files.map(async (file) => Buffer.from(await file.arrayBuffer())));
  const modelPhotoBytes = modelPhoto ? Buffer.from(await modelPhoto.arrayBuffer()) : null;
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
  if (modelPhoto && modelPhotoBytes) {
    const png = modelPhotoBytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
    const jpeg = modelPhotoBytes[0] === 0xff && modelPhotoBytes[1] === 0xd8 && modelPhotoBytes[2] === 0xff;
    const webp = modelPhotoBytes.length >= 12 && modelPhotoBytes.toString("ascii", 0, 4) === "RIFF" && modelPhotoBytes.toString("ascii", 8, 12) === "WEBP";
    if (!(modelPhoto.type === "image/png" && png) && !(modelPhoto.type === "image/jpeg" && jpeg) && !(modelPhoto.type === "image/webp" && webp)) {
      return NextResponse.json({ error: "模特照片内容与图片格式不匹配，请重新选择图片。" }, { status: 415 });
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
  if (modelPhoto && modelPhotoBytes) imageData.push(dataUrl(modelPhoto, modelPhotoBytes));
  const creativePrompt = buildPrompt(tool, promptText, productName, modelChoice, scenes, replicaType, replicaFidelity, replicaRatio, productFiles.length, referenceFiles.length, aplusResolution, aplusRatio, replicaResolution, suiteType, suiteResolution, suiteRatio, modelProfile, tryonResolution, tryonRatio);
  const userDir = path.join(process.env.NOBE_STORAGE_DIR || "/data/nobe-images", session.user.id);
  await mkdir(userDir, { recursive: true });
  const tasks: { taskId: string; status: string }[] = [];
  const errors: string[] = [];

  for (const localTaskId of taskIds) {
    const sourcePath = path.join(userDir, localTaskId + "-source" + extensionFor(files[0]!.type));
    let acceptedProviderTaskId: string | null = null;
    try {
      await writeFile(sourcePath, imageBytes[0]!, { flag: "wx" });
      const aplusGptDimensions: Record<string, Record<string, string>> = {
        "1K": { "1:1": "1024x1024", "4:3": "1365x1024", "3:4": "1024x1365", "16:9": "1536x864" },
        "2K": { "1:1": "2048x2048", "4:3": "2048x1536", "3:4": "1536x2048", "16:9": "2048x1152" },
      };
      const tryonGptDimensions: Record<string, Record<string, string>> = {
        "1K": { "1:1": "1024x1024", "4:3": "1365x1024", "3:4": "1024x1365", "16:9": "1536x864", "9:16": "864x1536", "3:2": "1536x1024", "2:3": "1024x1536", "21:9": "1536x658" },
        "2K": { "1:1": "2048x2048", "4:3": "2048x1536", "3:4": "1536x2048", "16:9": "2048x1152", "9:16": "1152x2048", "3:2": "2048x1365", "2:3": "1365x2048", "21:9": "2048x878" },
      };
      const replicaGptDimensions: Record<string, Record<string, string>> = {
        "1K": { "1:1": "1024x1024", "3:4": "1024x1365", "4:5": "1024x1280", "16:9": "1536x864", "9:16": "864x1536" },
        "2K": { "1:1": "2048x2048", "3:4": "1536x2048", "4:5": "1638x2048", "16:9": "2048x1152", "9:16": "1152x2048" },
      };
      const body = model === "nano-banana-3"
        ? { model, prompt: creativePrompt, images: imageData, aspectRatio: tool === "tryon" ? tryonRatio : tool === "aplus" ? aplusRatio : tool === "suite" ? suiteRatio : isReplica && replicaRatio !== "reference" ? replicaRatio : "1:1", imageSize: tool === "tryon" ? tryonResolution : tool === "aplus" ? aplusResolution : tool === "suite" ? suiteResolution : isReplica ? replicaResolution : "1K", replyType: "json" }
        : { model, prompt: creativePrompt, images: imageData, aspectRatio: tool === "tryon" ? tryonGptDimensions[tryonResolution]![tryonRatio]! : tool === "aplus" ? aplusGptDimensions[aplusResolution]![aplusRatio]! : tool === "suite" ? aplusGptDimensions[suiteResolution]![suiteRatio]! : isReplica ? replicaGptDimensions[replicaResolution]![replicaRatio === "reference" ? "1:1" : replicaRatio]! : "1024x1024", quality: "auto", replyType: "json" };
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
