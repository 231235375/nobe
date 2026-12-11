import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [user, account, invitedCount, transactions] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.user.id }, select: { referralCode: true } }),
    prisma.pointsAccount.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, balance: 0 },
      update: {},
      select: { balance: true },
    }),
    prisma.invitation.count({ where: { inviterId: session.user.id } }),
    prisma.pointsTransaction.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: { id: true, amount: true, type: true, createdAt: true },
    }),
  ]);

  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
  const referralUrl = new URL("/signup", process.env.BETTER_AUTH_URL || request.url);
  referralUrl.searchParams.set("ref", user.referralCode);

  return NextResponse.json({
    balance: account.balance,
    referralCode: user.referralCode,
    referralUrl: referralUrl.toString(),
    invitedCount,
    transactions,
  });
}

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const code = typeof body.code === "string" ? body.code.trim() : "";
    if (!code || code.length > 128) {
      return NextResponse.json({ error: "Invalid referral code" }, { status: 400 });
    }

    const newAccount = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { createdAt: true },
    });
    if (!newAccount || Date.now() - newAccount.createdAt.getTime() > 24 * 60 * 60 * 1000) {
      return NextResponse.json({ error: "Referral codes can only be applied within 24 hours of registration." }, { status: 403 });
    }

    const priorSuccessfulProcess = await prisma.processedImage.count({
      where: { userId: session.user.id },
    });
    if (priorSuccessfulProcess > 0) {
      return NextResponse.json({ error: "Referral codes must be applied before your first successful image." }, { status: 409 });
    }

    const inviter = await prisma.user.findUnique({
      where: { referralCode: code },
      select: { id: true },
    });
    if (!inviter) return NextResponse.json({ error: "Referral code not found" }, { status: 404 });
    if (inviter.id === session.user.id) {
      return NextResponse.json({ error: "You cannot use your own referral code" }, { status: 400 });
    }

    const existing = await prisma.invitation.findUnique({
      where: { invitedUserId: session.user.id },
      select: { inviterId: true },
    });
    if (existing) {
      return NextResponse.json(
        { error: "A referral code has already been applied to this account" },
        { status: 409 }
      );
    }

    await prisma.invitation.create({
      data: {
        inviterId: inviter.id,
        invitedUserId: session.user.id,
        referralCode: code,
      },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to apply referral code:", error);
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ error: "A referral code has already been applied to this account" }, { status: 409 });
    }
    return NextResponse.json({ error: "Unable to apply referral code" }, { status: 500 });
  }
}
