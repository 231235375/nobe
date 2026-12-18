import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await prisma.siteSetting.findUnique({ where: { id: "global" }, select: { siteName: true } }).catch(() => null);
  return { title: `服务与条款 - ${settings?.siteName || "Nobe"}` };
}

export default async function TermsOfServicePage() {
  const settings = await prisma.siteSetting.findUnique({ where: { id: "global" }, select: { termsOfServiceContent: true } }).catch(() => null);
  const content = settings?.termsOfServiceContent || "";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950/55 px-4 py-8 text-foreground backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-title"
        className="relative flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border/70 bg-background shadow-2xl shadow-black/25"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-border px-6 py-5 sm:px-8">
          <h1 id="legal-title" className="text-xl font-semibold tracking-tight sm:text-2xl">服务与条款</h1>
          <Link href="/" aria-label="关闭" className="flex h-9 w-9 items-center justify-center rounded-full text-2xl leading-none text-muted-foreground transition hover:bg-muted hover:text-foreground">×</Link>
        </header>
        <div className="overflow-y-auto px-6 py-6 sm:px-8 sm:py-8">
          <div className="whitespace-pre-wrap break-words text-sm leading-8 text-muted-foreground sm:text-base">{content || "本页面内容尚未设置，请联系网站管理员。"}</div>
        </div>
        <footer className="flex shrink-0 justify-end border-t border-border px-6 py-4 sm:px-8">
          <Link href="/" className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90">我知道了</Link>
        </footer>
      </section>
    </main>
  );
}
