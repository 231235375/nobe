import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const now = new Date();
  const item = await prisma.announcement.findFirst({
    where: { active: true, AND: [{ OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gt: now } }] }] },
    orderBy: [{ updatedAt: "desc" }],
    select: { id: true, title: true, content: true, style: true, buttonText: true },
  });
  return NextResponse.json({ item }, { headers: { "Cache-Control": "no-store, max-age=0" } });
}
