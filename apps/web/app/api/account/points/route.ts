import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [account, transactions] = await Promise.all([
    prisma.pointsAccount.findUnique({
      where: { userId: session.user.id },
      select: { balance: true },
    }),
    prisma.pointsTransaction.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { id: true, amount: true, type: true, description: true, createdAt: true },
    }),
  ]);

  return NextResponse.json({ balance: account?.balance ?? 0, transactions });
}
