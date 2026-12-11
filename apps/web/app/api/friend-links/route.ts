import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const items = await prisma.friendLink.findMany({
    where: { active: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, url: true },
  });
  return NextResponse.json({ items }, { headers: { "Cache-Control": "no-store" } });
}
