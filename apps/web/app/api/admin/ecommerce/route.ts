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
  const [setting, grsaiKey] = await Promise.all([
    prisma.siteSetting.findUnique({
      where: { id: "global" },
      select: { ecommerceGptEnabled: true, ecommerceGptPointsCost: true, ecommerceNanoEnabled: true, ecommerceNanoPointsCost: true },
    }),
    getGrsAIApiKey(),
  ]);
  return NextResponse.json({
    configured: !!grsaiKey,
    gptEnabled: setting?.ecommerceGptEnabled ?? false,
    gptPointsCost: setting?.ecommerceGptPointsCost ?? 5,
    nanoEnabled: setting?.ecommerceNanoEnabled ?? false,
    nanoPointsCost: setting?.ecommerceNanoPointsCost ?? 5,
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" ||
      typeof body.gptEnabled !== "boolean" || typeof body.nanoEnabled !== "boolean") {
    return NextResponse.json({ error: "无效的电商创作配置。" }, { status: 400 });
  }
  const gptPointsCost = Number(body.gptPointsCost);
  const nanoPointsCost = Number(body.nanoPointsCost);
  if (![gptPointsCost, nanoPointsCost].every((value) => Number.isSafeInteger(value) && value >= 0 && value <= 10000)) {
    return NextResponse.json({ error: "模型积分消耗必须是 0 到 10000 之间的整数。" }, { status: 400 });
  }
  if ((body.gptEnabled || body.nanoEnabled) && !await getGrsAIApiKey()) {
    return NextResponse.json({ error: "请先在上方配置 GrsAI API Key，再启用电商创作模型。" }, { status: 400 });
  }
  const saved = await prisma.siteSetting.upsert({
    where: { id: "global" },
    create: { id: "global", ecommerceGptEnabled: body.gptEnabled, ecommerceGptPointsCost: gptPointsCost, ecommerceNanoEnabled: body.nanoEnabled, ecommerceNanoPointsCost: nanoPointsCost },
    update: { ecommerceGptEnabled: body.gptEnabled, ecommerceGptPointsCost: gptPointsCost, ecommerceNanoEnabled: body.nanoEnabled, ecommerceNanoPointsCost: nanoPointsCost },
    select: { ecommerceGptEnabled: true, ecommerceGptPointsCost: true, ecommerceNanoEnabled: true, ecommerceNanoPointsCost: true },
  });
  return NextResponse.json({ success: true, configured: true, gptEnabled: saved.ecommerceGptEnabled, gptPointsCost: saved.ecommerceGptPointsCost, nanoEnabled: saved.ecommerceNanoEnabled, nanoPointsCost: saved.ecommerceNanoPointsCost });
}
