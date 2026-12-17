"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { useLanguage } from "@/components/language-provider";
import SiteHeader from "@/components/SiteHeader";
import LanguageToggle from "@/components/LanguageToggle";
import { AnimatedThemeToggler } from "@workspace/ui/components/animated-theme-toggler";
export default function SettingsPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const { data: session, isPending } = authClient.useSession();
  useEffect(() => { if (!isPending && !session) router.replace("/signin"); }, [isPending, session, router]);
  if (isPending) return <main className="grid min-h-screen place-items-center">{t("loading")}</main>;
  if (!session) return null;
  return <main className="min-h-screen bg-muted/30"><SiteHeader /><div className="mx-auto max-w-3xl p-5 md:p-10"><Link href="/workspace" className="inline-flex items-center rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="mr-2 h-4 w-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>{t("goToApp")}</Link><h1 className="mt-5 text-2xl font-bold">{t("settings")}</h1><p className="mt-1 text-sm text-muted-foreground">{t("settingsDesc")}</p><section className="mt-7 space-y-6 rounded-2xl border bg-background p-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="font-semibold">{t("languageLabel")}</h2><p className="mt-1 text-sm text-muted-foreground">{t("languageDesc")}</p></div><LanguageToggle /></div><div className="flex items-center justify-between gap-4 border-t pt-5"><div><h2 className="font-semibold">{t("appearance")}</h2><p className="mt-1 text-sm text-muted-foreground">{t("appearanceDesc")}</p></div><AnimatedThemeToggler /></div></section></div></main>;
}
