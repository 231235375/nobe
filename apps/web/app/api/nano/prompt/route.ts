import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { getGrsAIApiKey } from "@/lib/grsai";

export const runtime = "nodejs";

const allowedLanguages = new Set(["zh", "en", "ja", "ko", "fr", "de"]);

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "请先登录后使用 AI 自动生成。" }, { status: 401 });

  const apiKey = await getGrsAIApiKey();
  if (!apiKey) return NextResponse.json({ error: "GrsAI API Key 尚未配置，请联系管理员。" }, { status: 503 });

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "请求参数无效。" }, { status: 400 });

  const mode = body.mode === "layers" ? "layers" : "background";
  const currentPrompt = typeof body.currentPrompt === "string" ? body.currentPrompt.trim().slice(0, 3000) : "";
  const preserveDetails = Array.isArray(body.preserveDetails)
    ? body.preserveDetails.filter((item: unknown): item is string => typeof item === "string").slice(0, 8)
    : [];
  const layerSelection = body.layerSelection === "manual" ? "manual" : "auto";
  const numLayers = Number(body.numLayers);
  const language = typeof body.language === "string" && allowedLanguages.has(body.language) ? body.language : "zh";

  const systemPrompt = language === "en"
    ? "You are a professional image editing prompt engineer. Write one concise but detailed instruction that the image model can execute directly. Output only the final prompt, without explanations, headings, markdown, or quotation marks."
    : "你是一名专业的 AI 图像编辑提示词工程师。请根据用户的任务生成一段可直接交给 Nano Banana 3 执行的高质量描述词。只输出最终描述词，不要解释、标题、Markdown 或引号。";
  const task = mode === "layers"
    ? (language === "en"
      ? `Create a precise layer-separation prompt. The mode is ${layerSelection === "manual" ? `manual, exactly ${Math.min(6, Math.max(3, numLayers || 3))} layers` : "automatic layer detection"}. Explicitly preserve original canvas size, coordinates, proportions, colors, textures and details; keep layers independently editable and aligned so they can reconstruct the original image. Do not invent missing content.`
      : `生成图层拆分任务的描述词。当前模式：${layerSelection === "manual" ? `手动指定，必须严格拆分为 ${Math.min(6, Math.max(3, numLayers || 3))} 层` : "智能自动识别图层"}。要求每层独立、边缘准确、透明背景、保持原画布尺寸和原始坐标，图层叠加后能够还原原图；不得改变主体内容、比例、颜色、纹理和文字，不得凭空添加元素。`)
    : (language === "en"
      ? "Create a high-fidelity background-removal or local-edit prompt. Preserve the exact subject identity, silhouette, fine hair, transparent materials, holes, text, logos, original colors, texture and all authentic details. Avoid repainting, redesigning, cropping, scaling or altering the subject."
      : "生成高保真背景移除或局部修改描述词。必须完整保留主体身份、轮廓、细微发丝、透明及半透明材质、镂空、文字、标志、原始颜色、纹理和真实细节；禁止重绘、重设计、裁剪、缩放或改变主体。");
  const userPrompt = [
    task,
    preserveDetails.length ? `用户特别要求保留：${preserveDetails.join("、")}。` : "",
    currentPrompt ? `用户已有描述词，请在此基础上优化并补充，不要丢失原意：${currentPrompt}` : "用户没有提供初始描述词，请根据任务生成完整、明确、可执行的描述词。",
  ].filter(Boolean).join("\n\n");

  try {
    const response = await fetch("https://grsaiapi.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gemini-3.8-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: 1200,
      }),
      signal: AbortSignal.timeout(45000),
      cache: "no-store",
    });
    const data = await response.json().catch(() => null) as {
      choices?: { message?: { content?: string | { type?: string; text?: string }[] } }[];
      error?: string | { message?: string };
    } | null;
    if (!response.ok) {
      const detail = typeof data?.error === "string" ? data.error : data?.error?.message;
      return NextResponse.json({ error: detail || `GrsAI 请求失败（${response.status}），请检查 API Key 或稍后重试。` }, { status: 502 });
    }
    const content = data?.choices?.[0]?.message?.content;
    const prompt = typeof content === "string"
      ? content
      : Array.isArray(content) ? content.map((part) => part.text || "").join("\n") : "";
    if (!prompt.trim()) return NextResponse.json({ error: "Gemini 3.8 Flash 未返回有效描述词，请重试。" }, { status: 502 });
    return NextResponse.json({ prompt: prompt.trim().slice(0, 4000) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Gemini prompt generation failed:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: error instanceof Error && error.name === "TimeoutError" ? "AI 描述词生成超时，请稍后重试。" : "AI 描述词生成暂时不可用，请稍后重试。" }, { status: 502 });
  }
}
