import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const settings = await prisma.siteSetting.findUnique({ where: { id: "global" }, select: { paymentPackagesJson: true } });
  let packages: any[] = [];
  try {
    const parsed = JSON.parse(settings?.paymentPackagesJson || "[]");
    if (Array.isArray(parsed)) packages = parsed.filter((item) => item && item.active === true);
  } catch { packages = []; }
  packages.sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0));
  return NextResponse.json({ packages: packages.map(({ id, name, priceCents, points, bonusPoints, description }) => ({ id, name, priceCents, points, bonusPoints, description })) });
}
