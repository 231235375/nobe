import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { encryptBananaApiKey } from "@/lib/bananaapi";

async function isAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return false;
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { email: true, role: true } });
  const configuredAdmin = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return user?.role === "admin" || (!!configuredAdmin && user?.email.toLowerCase() === configuredAdmin);
}

export async function GET() {
  if (!await isAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const setting = await prisma.siteSetting.findUnique({
    where: { id: "global" },
    select: { bananaApiKeyEncrypted: true, nanoProvider: true },
  });
  return NextResponse.json({
    configured: !!setting?.bananaApiKeyEncrypted,
    provider: setting?.nanoProvider === "bananaapi" ? "bananaapi" : "grsai",
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  if (!await isAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const update: { bananaApiKeyEncrypted?: string | null; nanoProvider?: string } = {};
  if (body.provider !== undefined) {
    if (body.provider !== "grsai" && body.provider !== "bananaapi") {
      return NextResponse.json({ error: "请选择有效的 Nano Banana 3 服务商。" }, { status: 400 });
    }
    update.nanoProvider = body.provider;
  }
  if (body.action === "clear") {
    update.bananaApiKeyEncrypted = null;
  } else if (body.apiKey !== undefined) {
    if (typeof body.apiKey !== "string") return NextResponse.json({ error: "请输入有效的 BananaAPI Key。" }, { status: 400 });
    const apiKey = body.apiKey.trim();
    if (apiKey.length < 8 || apiKey.length > 500) return NextResponse.json({ error: "API Key 长度无效，请检查后重试。" }, { status: 400 });
    try {
      update.bananaApiKeyEncrypted = encryptBananaApiKey(apiKey);
    } catch (error) {
      console.error("Banana API key encryption unavailable:", error instanceof Error ? error.message : "Unknown error");
      return NextResponse.json({ error: "服务器加密配置不可用，请联系技术管理员。" }, { status: 503 });
    }
  }
  if (body.provider === "bananaapi" && update.bananaApiKeyEncrypted === undefined) {
    const current = await prisma.siteSetting.findUnique({ where: { id: "global" }, select: { bananaApiKeyEncrypted: true } });
    if (!current?.bananaApiKeyEncrypted) return NextResponse.json({ error: "请先保存 BananaAPI Key，再切换服务商。" }, { status: 400 });
  }
  if (Object.keys(update).length === 0) return NextResponse.json({ error: "没有需要保存的设置。" }, { status: 400 });
  await prisma.siteSetting.upsert({ where: { id: "global" }, create: { id: "global", ...update }, update });
  const setting = await prisma.siteSetting.findUnique({ where: { id: "global" }, select: { bananaApiKeyEncrypted: true, nanoProvider: true } });
  return NextResponse.json({ success: true, configured: !!setting?.bananaApiKeyEncrypted, provider: setting?.nanoProvider === "bananaapi" ? "bananaapi" : "grsai" });
}
