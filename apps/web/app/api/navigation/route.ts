import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const surface = searchParams.get("surface") === "app" ? "app" : "home";
  const items = await prisma.navigationItem.findMany({
    where: { active: true, ...(surface === "home" ? { showOnHome: true } : { showInApp: true }) },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true, label: true, url: true, parentId: true, sortOrder: true },
  }).catch(() => []);
  return NextResponse.json({ items }, { headers: { "Cache-Control": "no-store" } });
}
