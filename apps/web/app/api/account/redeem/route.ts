import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function hashCode(code: string) {
  return createHash("sha256").update(code.replace(/[^a-z0-9]/gi, "").toUpperCase()).digest("hex");
}

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "请先登录后再兑换。" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const code = typeof body?.code === "string" ? body.code.trim() : "";
  const compact = code.replace(/[^a-z0-9]/gi, "").toUpperCase();
  if (compact.length !== 36 || !compact.startsWith("NOBE")) {
    return NextResponse.json({ error: "请输入有效的卡券兑换码。" }, { status: 400 });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const coupon = await tx.pointsCoupon.findUnique({ where: { codeHash: hashCode(compact) } });
      if (!coupon) throw new Error("COUPON_INVALID");
      const now = new Date();
      if (coupon.disabledAt) throw new Error("COUPON_DISABLED");
      if (coupon.expiresAt && coupon.expiresAt <= now) throw new Error("COUPON_EXPIRED");
      if (coupon.redeemedAt) throw new Error("COUPON_USED");

      const claimed = await tx.pointsCoupon.updateMany({
        where: {
          id: coupon.id,
          redeemedAt: null,
          disabledAt: null,
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
        data: { redeemedAt: now, redeemedById: session.user.id },
      });
      if (claimed.count !== 1) throw new Error("COUPON_USED");

      await tx.pointsAccount.upsert({
        where: { userId: session.user.id },
        create: { userId: session.user.id, balance: coupon.points },
        update: { balance: { increment: coupon.points } },
      });
      await tx.pointsTransaction.create({
        data: {
          userId: session.user.id,
          amount: coupon.points,
          type: "coupon_redemption",
          description: `卡券兑换（尾号 ${coupon.codeHint}）`,
          transactionKey: `coupon:${coupon.id}`,
        },
      });
      return { points: coupon.points };
    });
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const messages: Record<string, string> = {
      COUPON_INVALID: "卡券不存在，请检查兑换码。",
      COUPON_DISABLED: "这张卡券已被管理员停用。",
      COUPON_EXPIRED: "这张卡券已过期。",
      COUPON_USED: "这张卡券已被兑换，不能重复使用。",
    };
    if (messages[code]) return NextResponse.json({ error: messages[code] }, { status: 400 });
    console.error("Coupon redemption failed:", error);
    return NextResponse.json({ error: "兑换失败，请稍后重试。" }, { status: 500 });
  }
}
