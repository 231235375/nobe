import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const account = await prisma.pointsAccount.findUnique({
    where: { userId: session.user.id },
    select: { balance: true },
  });
  return NextResponse.json({ balance: account?.balance ?? 0 });
}
