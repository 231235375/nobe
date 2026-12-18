import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { encryptBriaApiKey } from "@/lib/bria";
import { encryptGrsAIApiKey } from "@/lib/grsai";
import { encryptBananaApiKey } from "@/lib/bananaapi";
import { encryptMinimaxH3ApiKey } from "@/lib/minimax-h3";

export const dynamic = "force-dynamic";

export async function GET() {
  const [userCount, setting] = await Promise.all([
    prisma.user.count(),
    prisma.siteSetting.findUnique({ where: { id: "global" }, select: { installedAt: true } }),
  ]);
  return NextResponse.json({ installed: userCount > 0 || !!setting?.installedAt }, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "安装信息无效，请检查后重试。" }, { status: 400 });
  }
  const expectedToken = process.env.NOBE_INSTALL_TOKEN;
  if (!expectedToken || typeof body.installToken !== "string" || body.installToken !== expectedToken) {
    return NextResponse.json({ error: "安装链接无效，请使用服务器安装脚本输出的专属链接。" }, { status: 403 });
  }

  const [userCount, current] = await Promise.all([
    prisma.user.count(),
    prisma.siteSetting.findUnique({ where: { id: "global" }, select: { installedAt: true } }),
  ]);
  if (userCount > 0 || current?.installedAt) {
    return NextResponse.json({ error: "网站已经完成安装，无需重复操作。" }, { status: 409 });
  }

  const siteName = typeof body.siteName === "string" ? body.siteName.trim() : "";
  const name = typeof body.adminName === "string" ? body.adminName.trim() : "";
  const email = typeof body.adminEmail === "string" ? body.adminEmail.trim().toLowerCase() : "";
  const password = typeof body.adminPassword === "string" ? body.adminPassword : "";
  if (!siteName || siteName.length > 80) return NextResponse.json({ error: "网站名称需为 1–80 个字符。" }, { status: 400 });
  if (!name || name.length > 40) return NextResponse.json({ error: "管理员名称需为 1–40 个字符。" }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "请输入有效的管理员邮箱。" }, { status: 400 });
  if (password.length < 8 || password.length > 128) return NextResponse.json({ error: "管理员密码需为 8–128 位。" }, { status: 400 });

  // Reserve the one-time installer before creating the first account.
  await prisma.siteSetting.upsert({
    where: { id: "global" },
    create: { id: "global", installedAt: null },
    update: {},
  });
  const reserved = await prisma.siteSetting.updateMany({
    where: { id: "global", installedAt: null },
    data: { installedAt: new Date() },
  });
  if (reserved.count !== 1) {
    return NextResponse.json({ error: "安装流程已在其他窗口启动，请刷新页面。" }, { status: 409 });
  }

  try {
    const created = await auth.api.signUpEmail({
      body: { name, email, password },
    });
    const updates: { siteName: string; installedAt: Date; briaApiKeyEncrypted?: string; grsaiApiKeyEncrypted?: string; bananaApiKeyEncrypted?: string; minimaxH3ApiKeyEncrypted?: string } = {
      siteName,
      installedAt: new Date(),
    };

    const briaKey = typeof body.briaApiKey === "string" ? body.briaApiKey.trim() : "";
    const grsaiKey = typeof body.grsaiApiKey === "string" ? body.grsaiApiKey.trim() : "";
    const bananaKey = typeof body.bananaApiKey === "string" ? body.bananaApiKey.trim() : "";
    const minimaxKey = typeof body.minimaxH3ApiKey === "string" ? body.minimaxH3ApiKey.trim() : "";
    if (briaKey) updates.briaApiKeyEncrypted = encryptBriaApiKey(briaKey);
    if (grsaiKey) updates.grsaiApiKeyEncrypted = encryptGrsAIApiKey(grsaiKey);
    if (bananaKey) updates.bananaApiKeyEncrypted = encryptBananaApiKey(bananaKey);
    if (minimaxKey) updates.minimaxH3ApiKeyEncrypted = encryptMinimaxH3ApiKey(minimaxKey);

    await prisma.$transaction([
      prisma.user.update({ where: { id: created.user.id }, data: { role: "admin" } }),
      prisma.siteSetting.update({
        where: { id: "global" },
        data: updates,
      }),
    ]);
    return NextResponse.json({ success: true });
  } catch (error) {
    await prisma.siteSetting.updateMany({
      where: { id: "global", installedAt: { not: null } },
      data: { installedAt: null },
    }).catch(() => undefined);
    const message = error instanceof Error ? error.message : "";
    if (/already|exists|unique/i.test(message)) {
      return NextResponse.json({ error: "管理员邮箱已被使用，请更换邮箱后重试。" }, { status: 409 });
    }
    console.error("Nobe installation failed:", error);
    return NextResponse.json({ error: "安装失败，请检查信息后重试。" }, { status: 500 });
  }
}
