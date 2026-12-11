import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { email: true, role: true },
  });
  const configuredAdmin = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const isAdmin = user?.role === "admin" ||
    (!!configuredAdmin && user?.email.toLowerCase() === configuredAdmin);
  if (!isAdmin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const [users, images, invitations, points, recentUsers, recentImages, recentInvitations, modelImages, modelPointTotals, modelSettings] = await Promise.all([
    prisma.user.count(),
    prisma.processedImage.count(),
    prisma.invitation.count(),
    prisma.pointsAccount.aggregate({ _sum: { balance: true } }),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    }),
    prisma.processedImage.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { id: true, originalName: true, userId: true, createdAt: true },
    }),
    prisma.invitation.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { id: true, status: true, createdAt: true, rewardedAt: true, inviter: { select: { email: true } }, invitedUser: { select: { email: true } } },
    }),
    prisma.processedImage.groupBy({ by: ["apiModel"], _count: { _all: true } }),
    prisma.pointsTransaction.groupBy({
      by: ["apiModel"],
      where: { apiModel: { not: null }, type: { in: ["background_removal", "processing_refund"] } },
      _sum: { amount: true },
    }),
    prisma.siteSetting.findUnique({ where: { id: "global" }, select: { briaDisplayName: true, nanoDisplayName: true } }),
  ]);

  const modelKeys = new Set(["bria_rmbg_3", "nano_banana_3", ...modelImages.map((item) => item.apiModel), ...modelPointTotals.map((item) => item.apiModel).filter((item): item is string => item !== null)]);
  const modelNames: Record<string, string> = {
    bria_rmbg_3: modelSettings?.briaDisplayName ?? "Bria RMBG 3.0",
    nano_banana_3: modelSettings?.nanoDisplayName ?? "Nano Banana 3",
  };
  const modelUsage = Array.from(modelKeys).map((apiModel) => {
    const imageCount = modelImages.find((item) => item.apiModel === apiModel)?._count._all ?? 0;
    const netPoints = modelPointTotals.find((item) => item.apiModel === apiModel)?._sum.amount ?? 0;
    return { apiModel, name: modelNames[apiModel] ?? apiModel, calls: imageCount, pointsConsumed: Math.max(0, -netPoints) };
  }).sort((a, b) => b.calls - a.calls);
  const totalPointsConsumed = modelUsage.reduce((total, item) => total + item.pointsConsumed, 0);

  return NextResponse.json({
    stats: {
      users,
      processedImages: images,
      invitations,
      outstandingPoints: points._sum.balance ?? 0,
      totalPointsConsumed,
    },
    modelUsage,
    recentUsers,
    recentImages,
    recentInvitations,
  });
}
