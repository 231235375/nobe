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
  const imageDataUrl = typeof body.imageDataUrl === "string" && body.imageDataUrl.length <= 7_000_000 ? body.imageDataUrl : "";
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(imageDataUrl)) {
    return NextResponse.json({ error: "请上传有效图片后再生成描述词（仅支持 JPG、PNG 或 WebP）。" }, { status: 400 });
  }
  const numLayers = Number(body.numLayers);
  const language = typeof body.language === "string" && allowedLanguages.has(body.language) ? body.language : "zh";

  const systemPrompt = "你是一名专业的 AI 图像编辑提示词工程师。请根据上传图片和任务，生成一段可直接交给 Nano Banana 3 执行的高质量英文描述词，并提供其准确、自然的简体中文翻译。必须只输出合法 JSON，不要 Markdown 代码块或其他说明，格式严格为：{\\"promptEnglish\\":\\"完整英文描述词\\",\\"promptChinese\\":\\"对应的简体中文翻译\\"}。英文描述词必须完整、可执行，中文翻译必须忠实对应英文内容，不得省略细节。";
  const task = mode === "layers"
    ? `请生成图层拆分任务的描述词。当前模式：${layerSelection === "manual" ? `手动指定，必须严格拆分为 ${Math.min(6, Math.max(3, numLayers || 3))} 层` : "智能自动识别图层"}。要求每层独立、边缘准确、透明背景、保持原画布尺寸和原始坐标，图层叠加后能够还原原图；不得改变主体内容、比例、颜色、纹理和文字，不得凭空添加元素。`
    : "请仔细识别用户上传的图片，围绕高精度抠图生成可直接执行的专业描述词。唯一目标是彻底移除图片背景，并完整保留前景主体。必须保留主体的全部真实部分、准确轮廓、细微发丝、毛发、细小结构、透明或半透明材质、镂空与负空间、文字、标志、原始颜色、纹理及所有细节。精确区分主体与背景并清理干净每一处边缘；主体周围及主体内部绝不能残留游离背景像素、零散色块、碎屑、杂点、背景溢色、白边黑边、光晕、阴影或残留物。不得误删任何主体像素，不得重绘、改变、裁剪或缩放主体。根据图片中实际观察到的主体类型、背景情况和边缘难点，给出有针对性的处理要求，不要写泛泛而谈的模板描述词。";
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
          { role: "user", content: [
            { type: "text", text: userPrompt },
            { type: "image_url", image_url: { url: imageDataUrl, detail: "high" } },
          ] },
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
    const raw = typeof content === "string"
      ? content
      : Array.isArray(content) ? content.map((part) => part.text || "").join("\\n") : "";
    const jsonText = raw.trim().replace(/^```(?:json)?\\s*/i, "").replace(/\\s*```$/, "");
    let parsed: { promptEnglish?: unknown; promptChinese?: unknown };
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      return NextResponse.json({ error: "AI 返回的中英文描述词格式无效，请重试。" }, { status: 502 });
    }
    const promptEnglish = typeof parsed.promptEnglish === "string" ? parsed.promptEnglish.trim() : "";
    const prompt = typeof parsed.promptChinese === "string" ? parsed.promptChinese.trim() : "";
    if (!promptEnglish || !prompt) return NextResponse.json({ error: "Gemini 3.8 Flash 未返回完整的中英文描述词，请重试。" }, { status: 502 });
    return NextResponse.json({ prompt: prompt.slice(0, 4000), promptEnglish: promptEnglish.slice(0, 4000) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Gemini prompt generation failed:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: error instanceof Error && error.name === "TimeoutError" ? "AI 描述词生成超时，请稍后重试。" : "AI 描述词生成暂时不可用，请稍后重试。" }, { status: 502 });
  }
}
