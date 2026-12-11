import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ isAdmin: false }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { email: true, role: true },
  });
  const configuredAdmin = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const isAdmin = user?.role === "admin" ||
    (!!configuredAdmin && user?.email.toLowerCase() === configuredAdmin);

  return NextResponse.json({ isAdmin });
}
