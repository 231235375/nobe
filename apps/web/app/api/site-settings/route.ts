import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const settings = await prisma.siteSetting.findUnique({ where: { id: "global" }, select: { siteName: true, footerText: true, logoUrl: true, termsOfServiceUrl: true, privacyPolicyUrl: true } }).catch(() => null);
  return NextResponse.json({ siteName: settings?.siteName || "Nobe", footerText: settings?.footerText || "Powered by Nobe", logoUrl: settings?.logoUrl || null, termsOfServiceUrl: settings?.termsOfServiceUrl || "", privacyPolicyUrl: settings?.privacyPolicyUrl || "" }, {
    headers: { "Cache-Control": "no-store" },
  });
}
