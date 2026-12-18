import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { randomUUID } from "crypto";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { encryptAlipayPrivateKey } from "@/lib/alipay";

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
  return value.map((item: any) => {
    const name = typeof item?.name === "string" ? item.name.trim().slice(0, 60) : "";
    const priceCents = Number(item?.priceCents);
    const points = Number(item?.points);
    const bonusPoints = Number(item?.bonusPoints ?? 0);
    const sortOrder = Number(item?.sortOrder ?? 0);
    if (!name || !Number.isSafeInteger(priceCents) || priceCents < 1 || priceCents > 100000000 ||
      !Number.isSafeInteger(points) || points < 1 || points > 100000000 ||
      !Number.isSafeInteger(bonusPoints) || bonusPoints < 0 || bonusPoints > 100000000 ||
      !Number.isSafeInteger(sortOrder) || sortOrder < -10000 || sortOrder > 10000) {
      throw new Error("请检查套餐名称、价格、积分和排序，数值必须为有效整数。");
    }
    return {
      id: typeof item.id === "string" && item.id.length <= 80 ? item.id : randomUUID(),
      name, priceCents, points, bonusPoints,
      description: typeof item.description === "string" ? item.description.trim().slice(0, 200) : "",
      sortOrder, active: item.active !== false,
    };
  });
}

export async function GET() {
  const access = await requireAdmin();
  if ("error" in access) return access.error;
  const settings = await prisma.siteSetting.upsert({
    where: { id: "global" }, create: { id: "global" }, update: {},
    select: { paymentPackagesJson: true, alipayOfficialEnabled: true, alipayOfficialAppId: true, alipayOfficialPrivateKeyEncrypted: true, alipayOfficialPublicKey: true, alipayOfficialGateway: true, alipayOfficialNotifyUrl: true, alipayOfficialReturnUrl: true },
  });
  let packages = [];
  try { packages = JSON.parse(settings.paymentPackagesJson || "[]"); } catch { packages = []; }
  return NextResponse.json({ packages, alipayOfficialEnabled: settings.alipayOfficialEnabled, alipayOfficialAppId: settings.alipayOfficialAppId || "", alipayOfficialPrivateKeyConfigured: !!settings.alipayOfficialPrivateKeyEncrypted, alipayOfficialPublicKeyConfigured: !!settings.alipayOfficialPublicKey, alipayOfficialGateway: settings.alipayOfficialGateway, alipayOfficialNotifyUrl: settings.alipayOfficialNotifyUrl || "", alipayOfficialReturnUrl: settings.alipayOfficialReturnUrl || "" });
}

export async function PUT(request: NextRequest) {
  const access = await requireAdmin();
  if ("error" in access) return access.error;
  try {
    const body = await request.json();
    const packages = parsePackages(body.packages);
    const alipayOfficialEnabled = body.alipayOfficialEnabled === true;
    const alipayOfficialAppId = typeof body.alipayOfficialAppId === "string" ? body.alipayOfficialAppId.trim().slice(0, 120) : "";
    const privateKeyInput = typeof body.alipayOfficialPrivateKey === "string" ? body.alipayOfficialPrivateKey.trim() : "";
    const publicKeyInput = typeof body.alipayOfficialPublicKey === "string" ? body.alipayOfficialPublicKey.trim() : "";
    let alipayOfficialPrivateKeyEncrypted: string | undefined;
    if (privateKeyInput) {
      if (privateKeyInput.length < 30 || privateKeyInput.length > 12000) throw new Error("支付宝应用私钥格式或长度不正确。");
      alipayOfficialPrivateKeyEncrypted = encryptAlipayPrivateKey(privateKeyInput);
    }
    const alipayOfficialPublicKey = publicKeyInput ? publicKeyInput.slice(0, 12000) : undefined;
    const alipayOfficialGateway = typeof body.alipayOfficialGateway === "string" && body.alipayOfficialGateway.trim()
      ? body.alipayOfficialGateway.trim().slice(0, 500) : "https://openapi.alipay.com/gateway.do";
    const alipayOfficialNotifyUrl = typeof body.alipayOfficialNotifyUrl === "string" ? body.alipayOfficialNotifyUrl.trim().slice(0, 500) : "";
    const alipayOfficialReturnUrl = typeof body.alipayOfficialReturnUrl === "string" ? body.alipayOfficialReturnUrl.trim().slice(0, 500) : "";
    await prisma.siteSetting.upsert({
      where: { id: "global" }, create: { id: "global", paymentPackagesJson: JSON.stringify(packages), alipayOfficialEnabled, alipayOfficialAppId, alipayOfficialPrivateKeyEncrypted: alipayOfficialPrivateKeyEncrypted ?? null, alipayOfficialPublicKey: alipayOfficialPublicKey ?? null, alipayOfficialGateway, alipayOfficialNotifyUrl, alipayOfficialReturnUrl },
      update: { paymentPackagesJson: JSON.stringify(packages), alipayOfficialEnabled, alipayOfficialAppId, ...(alipayOfficialPrivateKeyEncrypted ? { alipayOfficialPrivateKeyEncrypted } : {}), ...(alipayOfficialPublicKey !== undefined ? { alipayOfficialPublicKey } : {}), alipayOfficialGateway, alipayOfficialNotifyUrl, alipayOfficialReturnUrl },
    });
    return NextResponse.json({ success: true, packages });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "支付设置保存失败。" }, { status: 400 });
  }
}
