import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { encryptMinimaxH3ApiKey } from "@/lib/minimax-h3";

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return false;
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { email: true, role: true } });
  const configured = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return user?.role === "admin" || (!!configured && user?.email.toLowerCase() === configured);
}

export async function GET() {
  if (!await requireAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const setting = await prisma.siteSetting.findUnique({
    where: { id: "global" },
    select: { minimaxH3ApiKeyEncrypted: true, videoApiEnabled: true, videoPointsPerSecond: true },
  });
  const databaseConfigured = !!setting?.minimaxH3ApiKeyEncrypted;
  const environmentConfigured = !databaseConfigured && !!process.env.MINIMAX_H3_API_KEY?.trim();
  return NextResponse.json({
    configured: databaseConfigured || environmentConfigured,
    source: databaseConfigured ? "admin" : environmentConfigured ? "environment" : "none",
    enabled: setting?.videoApiEnabled ?? false,
    pointsPerSecond: setting?.videoPointsPerSecond ?? 1,
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "无效的配置参数。" }, { status: 400 });

  const current = await prisma.siteSetting.findUnique({
    where: { id: "global" },
    select: { minimaxH3ApiKeyEncrypted: true, videoApiEnabled: true, videoPointsPerSecond: true },
  });
  let encrypted = current?.minimaxH3ApiKeyEncrypted ?? null;
  if (body.action === "clear") encrypted = null;
  if (typeof body.apiKey === "string" && body.apiKey.trim()) {
    const key = body.apiKey.trim();
    if (key.length < 8 || key.length > 500) return NextResponse.json({ error: "API Key 长度无效。" }, { status: 400 });
    try { encrypted = encryptMinimaxH3ApiKey(key); }
    catch { return NextResponse.json({ error: "服务器加密配置不可用，请检查 BETTER_AUTH_SECRET。" }, { status: 503 }); }
  }

  const enabled = typeof body.enabled === "boolean" ? body.enabled : current?.videoApiEnabled ?? false;
  const pointsPerSecond = body.pointsPerSecond === undefined
    ? current?.videoPointsPerSecond ?? 1
    : Number(body.pointsPerSecond);
  if (!Number.isSafeInteger(pointsPerSecond) || pointsPerSecond < 0 || pointsPerSecond > 10000) {
    return NextResponse.json({ error: "每秒积分消耗必须是 0 到 10000 之间的整数。" }, { status: 400 });
  }
  if (enabled && !encrypted && !process.env.MINIMAX_H3_API_KEY?.trim()) {
    return NextResponse.json({ error: "启用前请先配置 API Key。" }, { status: 400 });
  }

  const saved = await prisma.siteSetting.upsert({
    where: { id: "global" },
    create: { id: "global", minimaxH3ApiKeyEncrypted: encrypted, videoApiEnabled: enabled, videoPointsPerSecond: pointsPerSecond },
    update: { minimaxH3ApiKeyEncrypted: encrypted, videoApiEnabled: enabled, videoPointsPerSecond: pointsPerSecond },
    select: { minimaxH3ApiKeyEncrypted: true, videoApiEnabled: true, videoPointsPerSecond: true },
  });
  const environmentConfigured = !saved.minimaxH3ApiKeyEncrypted && !!process.env.MINIMAX_H3_API_KEY?.trim();
  return NextResponse.json({
    success: true,
    configured: !!saved.minimaxH3ApiKeyEncrypted || environmentConfigured,
    source: saved.minimaxH3ApiKeyEncrypted ? "admin" : environmentConfigured ? "environment" : "none",
    enabled: saved.videoApiEnabled,
    pointsPerSecond: saved.videoPointsPerSecond,
  });
}
