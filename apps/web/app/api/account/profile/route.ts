import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, uid: true, name: true, email: true, image: true, createdAt: true, role: true },
  });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
  return NextResponse.json(user);
}

export async function PATCH(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.name !== "string") return NextResponse.json({ error: "Invalid name" }, { status: 400 });
  const name = body.name.trim();
  if (!name || name.length > 40) return NextResponse.json({ error: "昵称需为 1–40 个字符" }, { status: 400 });
  const user = await prisma.user.update({ where: { id: session.user.id }, data: { name }, select: { id: true, uid: true, name: true, email: true, image: true, createdAt: true, role: true } });
  return NextResponse.json(user);
}
