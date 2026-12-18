"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { Button } from "@workspace/ui/components/button";
import { AnimatedThemeToggler } from "@workspace/ui/components/animated-theme-toggler";
import Footer from "@/components/Footer";
import LanguageToggle from "@/components/LanguageToggle";
import DynamicNavigation from "@/components/DynamicNavigation";
import SiteLogo from "@/components/SiteLogo";
import MobileHeaderMenu from "@/components/MobileHeaderMenu";
import { useLanguage } from "@/components/language-provider";
import { IconArrowLeft, IconArrowUpRight, IconCompass, IconHome, IconSparkles } from "@tabler/icons-react";

export default function NotFound() {
  const { data: session, isPending } = authClient.useSession();
  const { t, language } = useLanguage();
  const badge = ({ zh: "NOBE · AI 图像工作室", en: "NOBE · AI IMAGE WORKSPACE", ja: "NOBE · AI画像ワークスペース", ko: "NOBE · AI 이미지 작업 공간", fr: "NOBE · ESPACE DE TRAVAIL IA", de: "NOBE · KI-ARBEITSBEREICH" })[language];

  return (
    <div className="flex min-h-screen flex-col overflow-hidden bg-background text-foreground">
      <header className="sticky top-0 z-50 w-full border-b bg-background/85 px-3 py-2 backdrop-blur-xl sm:px-6 md:px-10 md:py-4">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3">
          <Link href="/" aria-label={({ zh: "Nobe 首页", en: "Nobe home", ja: "Nobe ホーム", ko: "Nobe 홈", fr: "Accueil Nobe", de: "Nobe-Startseite" })[language]} className="flex shrink-0 items-center hover:opacity-90">
            <SiteLogo />
          </Link>
          <nav className="hidden min-w-0 items-center gap-5 text-sm font-medium text-muted-foreground md:flex lg:gap-8">
            <DynamicNavigation surface="home" />
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden items-center gap-3 md:flex">
              <LanguageToggle />
              <AnimatedThemeToggler className="cursor-pointer" />
              {isPending ? (
                <div className="h-9 w-24 animate-pulse rounded-full bg-muted/50" />
              ) : session ? (
                <Button render={<Link href="/workspace" />} nativeButton={false} className="cursor-pointer rounded-full px-4">
                  {t("goToApp")}
                </Button>
              ) : (
                <>
                  <Button render={<Link href="/signup" />} nativeButton={false} className="cursor-pointer rounded-full px-4">
                    {t("signUp")}
                  </Button>
                  <Button variant="secondary" render={<Link href="/signin" />} nativeButton={false} className="cursor-pointer rounded-full px-4">
                    {t("signIn")}
                  </Button>
                </>
              )}
            </div>
            <MobileHeaderMenu authMode={isPending ? "pending" : session ? "authenticated" : "guest"} surface="home" />
          </div>
        </div>
      </header>

      <main className="relative flex flex-1 items-center justify-center px-5 py-20 sm:px-8 sm:py-28">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute left-1/2 top-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/[0.07] blur-3xl" />
          <div className="absolute left-[12%] top-[18%] h-28 w-28 rounded-full border border-primary/10" />
          <div className="absolute bottom-[16%] right-[12%] h-20 w-20 rounded-full border border-primary/10" />
          <div className="absolute left-[18%] top-[30%] h-2 w-2 rounded-full bg-primary/40" />
          <div className="absolute bottom-[28%] right-[22%] h-3 w-3 rounded-full bg-primary/30" />
        </div>

        <section className="relative z-10 mx-auto w-full max-w-3xl text-center">
          <div className="mx-auto mb-8 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.06] px-4 py-2 text-xs font-semibold tracking-[0.18em] text-primary sm:text-sm">
            <IconSparkles size={16} stroke={1.8} />
            {badge}
          </div>
          <div className="relative mx-auto mb-2 w-fit">
            <span className="select-none font-heading text-[clamp(8rem,25vw,17rem)] font-bold leading-[0.78] tracking-[-0.09em] text-foreground/[0.055]">404</span>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-[26px] border border-primary/20 bg-background/85 text-primary shadow-[0_18px_60px_-24px_rgba(99,102,241,0.55)] backdrop-blur sm:h-24 sm:w-24">
                <IconCompass className="h-10 w-10 sm:h-12 sm:w-12" stroke={1.35} />
              </div>
            </div>
          </div>
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.24em] text-primary">{t("notFoundEyebrow")}</p>
          <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl">{t("notFoundTitle")}</h1>
          <p className="mx-auto mt-5 max-w-xl text-pretty text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8">
            {t("notFoundDesc")}
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button render={<Link href="/" />} nativeButton={false} className="h-12 min-w-40 cursor-pointer rounded-full px-6">
              <IconHome className="mr-2 h-4 w-4" />
              {t("backHome")}
            </Button>
            <Button variant="outline" render={<Link href={session ? "/workspace" : "/signin"} />} nativeButton={false} className="h-12 min-w-40 cursor-pointer rounded-full px-6">
              {session ? t("goWorkspace") : t("loginWorkspace")}
              <IconArrowUpRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
          <Link href="/" className="mt-8 inline-flex items-center gap-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground">
            <IconArrowLeft size={14} />
            {t("backNobeHome")}
          </Link>
        </section>
      </main>

      <Footer showFriendLinks={false} alwaysShow showOnMobile />
    </div>
  );
}
