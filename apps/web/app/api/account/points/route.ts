import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [account, transactions, settings] = await Promise.all([
    prisma.pointsAccount.findUnique({
      where: { userId: session.user.id },
      select: { balance: true },
    }),
    prisma.pointsTransaction.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { id: true, amount: true, type: true, description: true, createdAt: true },
    }),
    prisma.siteSetting.findUnique({ where: { id: "global" }, select: { briaPointsCost: true, nanoPointsCost: true, nano1KPointsCost: true, nano2KPointsCost: true, nano4KPointsCost: true, nano8KPointsCost: true, pointsPerImage: true, briaDisplayName: true, briaDescription: true, nanoDisplayName: true, nanoDescription: true, workspaceUploadHint: true, workspaceIntroText: true, briaApiEnabled: true, nanoApiEnabled: true, nanoProvider: true } }),
  ]);

  return NextResponse.json({ balance: account?.balance ?? 0, transactions, briaPointsCost: settings?.briaPointsCost ?? settings?.pointsPerImage ?? 1, nanoPointsCost: settings?.nanoPointsCost ?? 1,
    nanoSizePointsCosts: { "1K": settings?.nano1KPointsCost ?? settings?.nanoPointsCost ?? 1, "2K": settings?.nano2KPointsCost ?? settings?.nanoPointsCost ?? 1, "4K": settings?.nano4KPointsCost ?? settings?.nanoPointsCost ?? 1, "8K": settings?.nano8KPointsCost ?? settings?.nanoPointsCost ?? 1 },
    briaDisplayName: settings?.briaDisplayName ?? "Bria RMBG 3.0",
    briaDescription: settings?.briaDescription ?? "快速一键智能抠图，精准识别主体并保留边缘细节。",
    nanoDisplayName: settings?.nanoDisplayName ?? "Nano Banana 3",
    nanoDescription: settings?.nanoDescription ?? "AI 精细抠图，支持自定义描述词与透明背景。",
    workspaceUploadHint: settings?.workspaceUploadHint ?? "点击下方区域或拖放图片，开始处理。",
    workspaceIntroText: settings?.workspaceIntroText ?? "专注于精准抠图、保留细节与高品质图像处理的创作空间。", briaApiEnabled: settings?.briaApiEnabled ?? true, nanoApiEnabled: settings?.nanoApiEnabled ?? true, nanoProvider: settings?.nanoProvider === "bananaapi" ? "bananaapi" : "grsai" });
}
