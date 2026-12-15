import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import SiteHeader from "@/components/SiteHeader";
import Footer from "@/components/Footer";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await prisma.siteSetting.findUnique({ where: { id: "global" }, select: { siteName: true } }).catch(() => null);
  return { title: `服务与条款 - ${settings?.siteName || "Nobe"}` };
}

export default async function TermsOfServicePage() {
  const settings = await prisma.siteSetting.findUnique({ where: { id: "global" }, select: { siteName: true, termsOfServiceContent: true } }).catch(() => null);
  const content = settings?.termsOfServiceContent || "";
  return <main className="min-h-screen bg-background text-foreground"><SiteHeader /><article className="mx-auto min-h-[65vh] w-full max-w-4xl px-5 py-12 md:px-8 md:py-16"><h1 className="text-3xl font-semibold tracking-tight md:text-4xl">服务与条款</h1><div className="mt-8 whitespace-pre-wrap break-words text-sm leading-8 text-muted-foreground md:text-base">{content || "本页面内容尚未设置，请联系网站管理员。"}</div></article><Footer showFriendLinks={false} alwaysShow /></main>;
}
