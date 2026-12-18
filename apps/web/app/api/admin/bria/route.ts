import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { encryptBriaApiKey } from "@/lib/bria";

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
    select: { briaApiKeyEncrypted: true },
  });
  const databaseConfigured = !!setting?.briaApiKeyEncrypted;
  const environmentConfigured = !databaseConfigured && !!process.env.BRIA_API_KEY?.trim();
  return NextResponse.json({
    configured: databaseConfigured || environmentConfigured,
    source: databaseConfigured ? "admin" : environmentConfigured ? "environment" : "none",
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  if (!await isAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  if (body.action === "clear") {
    await prisma.siteSetting.upsert({
      where: { id: "global" },
      create: { id: "global", briaApiKeyEncrypted: null },
      update: { briaApiKeyEncrypted: null },
    });
    const environmentConfigured = !!process.env.BRIA_API_KEY?.trim();
    return NextResponse.json({ success: true, configured: environmentConfigured, source: environmentConfigured ? "environment" : "none" });
  }

  if (typeof body.apiKey !== "string") return NextResponse.json({ error: "请输入有效的 Bria API Key。" }, { status: 400 });
  const apiKey = body.apiKey.trim();
  if (apiKey.length < 8 || apiKey.length > 500) {
    return NextResponse.json({ error: "API Key 长度无效，请检查后重试。" }, { status: 400 });
  }

  let encrypted: string;
  try {
    encrypted = encryptBriaApiKey(apiKey);
  } catch (error) {
    console.error("Bria API key encryption is unavailable:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "服务器加密配置不可用，请联系技术管理员。" }, { status: 503 });
  }

  await prisma.siteSetting.upsert({
    where: { id: "global" },
    create: { id: "global", briaApiKeyEncrypted: encrypted },
    update: { briaApiKeyEncrypted: encrypted },
  });
  return NextResponse.json({ success: true, configured: true, source: "admin" });
}
