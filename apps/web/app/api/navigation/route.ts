import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const surface = searchParams.get("surface") === "app" ? "app" : "home";
  const mobile = searchParams.get("mobile") === "true";
  const items = await prisma.navigationItem.findMany({
    where: { active: true, ...(mobile ? { showOnMobile: true } : {}), ...(surface === "home" ? { showOnHome: true } : { showInApp: true }) },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true, label: true, url: true, parentId: true, sortOrder: true },
  }).catch(() => []);
  const visibleRoots = new Set(items.filter((item) => !item.parentId).map((item) => item.id));
  const filteredItems = items.filter((item) => !item.parentId || visibleRoots.has(item.parentId));
  return NextResponse.json({ items: filteredItems }, { headers: { "Cache-Control": "no-store" } });
}
