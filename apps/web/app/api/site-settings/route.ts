import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const settings = await prisma.siteSetting.findUnique({ where: { id: "global" }, select: { siteName: true, footerText: true } }).catch(() => null);
  return NextResponse.json({ siteName: settings?.siteName || "Nobe", footerText: settings?.footerText || "Powered by Nobe" }, {
    headers: { "Cache-Control": "no-store" },
  });
}
