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

  const [users, images, invitations, points, recentUsers, recentImages, recentInvitations] = await Promise.all([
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
  ]);

  return NextResponse.json({
    stats: {
      users,
      processedImages: images,
      invitations,
      outstandingPoints: points._sum.balance ?? 0,
    },
    recentUsers,
    recentImages,
    recentInvitations,
  });
}
