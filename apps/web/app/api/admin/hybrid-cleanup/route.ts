import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getGrsAIApiKey } from "@/lib/grsai";

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return false;
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { email: true, role: true } });
  const configuredAdmin = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return user?.role === "admin" || (!!configuredAdmin && user?.email.toLowerCase() === configuredAdmin);
}

export async function GET() {
  if (!await requireAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const setting = await prisma.siteSetting.findUnique({
    where: { id: "global" },
    select: { nanoHybridCleanupEnabled: true, nanoHybridCleanupPointsCost: true },
  });
  return NextResponse.json({
    enabled: setting?.nanoHybridCleanupEnabled ?? false,
    pointsCost: setting?.nanoHybridCleanupPointsCost ?? 1,
    grsaiConfigured: !!(await getGrsAIApiKey()),
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.enabled !== "boolean") {
    return NextResponse.json({ error: "请提供有效的智能精修启用状态。" }, { status: 400 });
  }
  const pointsCost = Number(body.pointsCost);
  if (!Number.isSafeInteger(pointsCost) || pointsCost < 0 || pointsCost > 10000) {
    return NextResponse.json({ error: "智能精修积分必须是 0 到 10000 之间的整数。" }, { status: 400 });
  }
  if (body.enabled) {
    const current = await prisma.siteSetting.findUnique({ where: { id: "global" }, select: { nanoProvider: true } });
    if (current?.nanoProvider === "bananaapi") {
      return NextResponse.json({ error: "智能精修目前要求 Nano Banana 3 服务商选择 GrsAI，请先切换服务商。" }, { status: 400 });
    }
    if (!await getGrsAIApiKey()) {
      return NextResponse.json({ error: "启用智能精修前，请先配置 GrsAI API Key。" }, { status: 400 });
    }
  }
  const saved = await prisma.siteSetting.upsert({
    where: { id: "global" },
    create: { id: "global", nanoHybridCleanupEnabled: body.enabled, nanoHybridCleanupPointsCost: pointsCost },
    update: { nanoHybridCleanupEnabled: body.enabled, nanoHybridCleanupPointsCost: pointsCost },
    select: { nanoHybridCleanupEnabled: true, nanoHybridCleanupPointsCost: true },
  });
  return NextResponse.json({ success: true, enabled: saved.nanoHybridCleanupEnabled, pointsCost: saved.nanoHybridCleanupPointsCost });
}
