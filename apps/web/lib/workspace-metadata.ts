import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";

type WorkspaceSeoKey = "workspace" | "cutout" | "video" | "history" | "ecommerce";

const pageSeo: Record<WorkspaceSeoKey, { title: string; description: string; keywords: string[] }> = {
  workspace: {
    title: "工作台",
    description: "Nobe AI 图像工作台，集中使用智能抠图、AI 图像处理和图生视频工具，管理创作内容与处理记录。",
    keywords: ["AI 图像工作台", "在线图像编辑", "AI 图片处理", "智能抠图", "图生视频", "创作工作台"],
  },
  cutout: {
    title: "智能抠图",
    description: "使用 Nobe AI 智能抠图工具快速移除图片背景，精准识别主体、保留边缘细节，并导出透明背景图片。",
    keywords: ["AI 智能抠图", "在线抠图", "图片去背景", "AI 背景移除", "透明 PNG", "图片背景处理"],
  },
  video: {
    title: "图生视频",
    description: "使用 Nobe 图生视频工具，将图片转换为动态视频，探索 AI 视频生成与图像创作。",
    keywords: ["AI 图生视频", "图片生成视频", "AI 视频生成", "图片转视频", "图像动画"],
  },
  ecommerce: {
    title: "电商创作",
    description: "Nobe AI 电商创作工作台，制作服饰穿戴图、电商套图、商品详情图与爆款参考图。",
    keywords: ["AI 电商创作", "服饰穿戴", "电商套图", "商品详情图", "商品图片生成", "爆款图复刻"],
  },
  history: {
    title: "处理历史",
    description: "在 Nobe 处理历史中查看和管理已生成的图片与视频内容，回顾创作记录并下载处理结果。",
    keywords: ["图片处理历史", "AI 创作记录", "生成历史", "图片下载管理", "视频生成记录"],
  },
};

export async function getWorkspacePageMetadata(page: WorkspaceSeoKey): Promise<Metadata> {
  const settings = await prisma.siteSetting.findUnique({
    where: { id: "global" },
    select: { siteName: true, keywords: true },
  }).catch(() => null);

  const globalKeywords = (settings?.keywords || "")
    .split(",")
    .map((keyword) => keyword.trim())
    .filter(Boolean);
  const seo = pageSeo[page];

  const siteName = settings?.siteName?.trim() || "Nobe";

  return {
    title: { absolute: `${seo.title} - ${siteName}` },
    description: seo.description,
    keywords: [...new Set([...seo.keywords, ...globalKeywords])],
    robots: { index: false, follow: false },
  };
}
