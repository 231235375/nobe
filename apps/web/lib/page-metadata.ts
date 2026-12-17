import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";

export async function getPageMetadata(pageTitle: string): Promise<Metadata> {
  const settings = await prisma.siteSetting.findUnique({
    where: { id: "global" },
    select: { siteName: true },
  }).catch(() => null);
  const siteName = settings?.siteName?.trim() || "Nobe";
  return { title: { absolute: `${pageTitle} - ${siteName}` } };
}
