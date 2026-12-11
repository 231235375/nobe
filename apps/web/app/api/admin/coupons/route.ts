import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { email: true, role: true } });
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (user?.role !== "admin" && !(adminEmail && user?.email.toLowerCase() === adminEmail)) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { adminId: session.user.id };
}

function makeCode() {
  const raw = randomBytes(16).toString("hex").toUpperCase();
  return `NOBE-${raw.match(/.{4}/g)!.join("-")}`;
}
function hashCode(code: string) {
  return createHash("sha256").update(code.replace(/[^a-z0-9]/gi, "").toUpperCase()).digest("hex");
}

export async function GET() {
  const access = await requireAdmin();
  if ("error" in access) return access.error;
  const coupons = await prisma.pointsCoupon.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    select: { id: true, batchId: true, codeHint: true, points: true, expiresAt: true, disabledAt: true, redeemedAt: true, redeemedById: true, createdAt: true },
  });
  const userIds = [...new Set(coupons.map((item) => item.redeemedById).filter((id): id is string => Boolean(id)))];
  const users = userIds.length ? await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, email: true } }) : [];
  const emailById = new Map(users.map((user) => [user.id, user.email]));
  return NextResponse.json({ coupons: coupons.map((item) => ({ ...item, redeemedByEmail: item.redeemedById ? emailById.get(item.redeemedById) ?? null : null })) });
}

export async function POST(request: NextRequest) {
  const access = await requireAdmin();
  if ("error" in access) return access.error;
  const body = await request.json().catch(() => null);
  const points = Number(body?.points);
  const quantity = Number(body?.quantity);
  const validDays = Number(body?.validDays ?? 30);
  if (!Number.isSafeInteger(points) || points < 1 || points > 10000) {
    return NextResponse.json({ error: "兑换积分必须是 1 到 10000 之间的整数。" }, { status: 400 });
  }
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 500) {
    return NextResponse.json({ error: "每批生成数量必须是 1 到 500 之间的整数。" }, { status: 400 });
  }
  if (!Number.isSafeInteger(validDays) || validDays < 0 || validDays > 3650) {
    return NextResponse.json({ error: "有效期必须是 0 到 3650 天之间的整数，0 表示永不过期。" }, { status: 400 });
  }

  const batchId = randomUUID();
  const expiresAt = validDays === 0 ? null : new Date(Date.now() + validDays * 24 * 60 * 60 * 1000);
  const generated: { code: string; codeHash: string; codeHint: string }[] = [];
  const seen = new Set<string>();
  while (generated.length < quantity) {
    const code = makeCode();
    const codeHash = hashCode(code);
    if (seen.has(codeHash)) continue;
    seen.add(codeHash);
    generated.push({ code, codeHash, codeHint: code.slice(-4) });
  }

  await prisma.pointsCoupon.createMany({
    data: generated.map((item) => ({
      batchId, codeHash: item.codeHash, codeHint: item.codeHint, points, expiresAt, createdById: access.adminId,
    })),
  });
  return NextResponse.json({
    success: true,
    batchId,
    points,
    quantity,
    expiresAt,
    codes: generated.map((item) => item.code),
  });
}

export async function PATCH(request: NextRequest) {
  const access = await requireAdmin();
  if ("error" in access) return access.error;
  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : "";
  const disabled = body?.disabled;
  if (!id || typeof disabled !== "boolean") return NextResponse.json({ error: "参数无效。" }, { status: 400 });
  const result = await prisma.pointsCoupon.updateMany({
    where: { id, redeemedAt: null },
    data: { disabledAt: disabled ? new Date() : null },
  });
  if (!result.count) return NextResponse.json({ error: "卡券不存在或已经兑换，无法修改。" }, { status: 404 });
  return NextResponse.json({ success: true });
}
