import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { randomUUID } from "crypto";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeLocalizedFields } from "@/lib/content-i18n";

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { email: true, role: true } });
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (user?.role !== "admin" && !(adminEmail && user?.email.toLowerCase() === adminEmail)) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { ok: true as const };
}

function parsePackages(value: unknown) {
  if (!Array.isArray(value) || value.length > 50) throw new Error("套餐数据格式不正确。");
  const ids = new Set<string>();
  return value.map((item: any) => {
    const name = typeof item?.name === "string" ? item.name.trim().slice(0, 60) : "";
    const priceCents = Number(item?.priceCents);
    const points = Number(item?.points);
    const bonusPoints = Number(item?.bonusPoints ?? 0);
    const sortOrder = Number(item?.sortOrder ?? 0);
    const id = typeof item?.id === "string" && item.id.length <= 80 ? item.id : randomUUID();
    if (!id || ids.has(id)) throw new Error("套餐 ID 无效或重复。");
    ids.add(id);
    if (!name || !Number.isSafeInteger(priceCents) || priceCents < 1 || priceCents > 100000000 ||
      !Number.isSafeInteger(points) || points < 1 || points > 100000000 ||
      !Number.isSafeInteger(bonusPoints) || bonusPoints < 0 || bonusPoints > 100000000 ||
      !Number.isSafeInteger(sortOrder) || sortOrder < -10000 || sortOrder > 10000) {
      throw new Error("请检查套餐名称、价格、积分和排序，数值必须为有效整数。");
    }
    return {
      id, name, translations: sanitizeLocalizedFields(item.translations), priceCents, points, bonusPoints,
      description: typeof item.description === "string" ? item.description.trim().slice(0, 200) : "",
      sortOrder, active: item.active !== false,
    };
  }).sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function GET() {
  const access = await requireAdmin();
  if ("error" in access) return access.error;
  const settings = await prisma.siteSetting.upsert({
    where: { id: "global" }, create: { id: "global" }, update: {},
    select: { paymentPackagesJson: true },
  });
  let packages: unknown = [];
  try { packages = JSON.parse(settings.paymentPackagesJson || "[]"); } catch { packages = []; }
  return NextResponse.json({ packages: Array.isArray(packages) ? packages : [] });
}

export async function PUT(request: NextRequest) {
  const access = await requireAdmin();
  if ("error" in access) return access.error;
  try {
    const body = await request.json();
    const packages = parsePackages(body.packages);
    await prisma.siteSetting.upsert({
      where: { id: "global" },
      create: { id: "global", paymentPackagesJson: JSON.stringify(packages) },
      update: { paymentPackagesJson: JSON.stringify(packages) },
    });
    return NextResponse.json({ success: true, packages });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "积分套餐保存失败。" }, { status: 400 });
  }
}
