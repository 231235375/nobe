"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@workspace/ui/components/button";
import { AnimatedThemeToggler } from "@workspace/ui/components/animated-theme-toggler";
import AvatarDropdown from "@/components/AvatarDropdown";
import DynamicNavigation from "@/components/DynamicNavigation";
import LanguageToggle from "@/components/LanguageToggle";
import MobileHeaderMenu from "@/components/MobileHeaderMenu";
import SiteLogo from "@/components/SiteLogo";
import CheckinRewardButton from "@/components/CheckinRewardButton";
import AnnouncementHistoryButton from "@/components/AnnouncementHistoryButton";

export default function SiteHeader() {
  const { data: session, isPending } = authClient.useSession();
  const { t, language } = useLanguage();

  return (
    <header className="sticky top-0 z-[100] w-full border-b border-[#e8e8ea] bg-white/95 px-4 py-2 backdrop-blur-xl sm:px-6 md:px-8 md:py-2.5 shadow-[0_1px_8px_rgba(0,0,0,0.025)]">
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4">
        <Link href="/" aria-label={({ zh: "Nobe 首页", en: "Nobe home", ja: "Nobe ホーム", ko: "Nobe 홈", fr: "Accueil Nobe", de: "Nobe-Startseite" })[language]} className="flex shrink-0 items-center gap-2 hover:opacity-90">
          <SiteLogo />
        </Link>
        <nav className="hidden min-w-0 flex-1 justify-center md:flex" aria-label={({ zh: "网站导航", en: "Site navigation", ja: "サイトナビゲーション", ko: "사이트 탐색", fr: "Navigation du site", de: "Seitennavigation" })[language]}>
          <DynamicNavigation surface="home" />
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden items-center gap-3 md:flex">
            <LanguageToggle />
            <AnimatedThemeToggler className="hover:cursor-pointer" />
            <AnnouncementHistoryButton />
            <CheckinRewardButton authenticated={!!session} />
            {isPending ? (
              <div className="h-9 w-24 animate-pulse rounded-full bg-muted/50" />
            ) : session ? (
              <>
                <Button size="sm" className="rounded-full px-4" render={<Link href="/workspace" />} nativeButton={false}>
                  {t("goToApp")}
                </Button>
                <AvatarDropdown session={session} />
              </>
            ) : (
              <>
                <Button size="sm" className="rounded-full px-4" render={<Link href="/signup" />} nativeButton={false}>
                  {t("signUp")}
                </Button>
                <Button size="sm" variant="secondary" className="rounded-full px-4" render={<Link href="/signin" />} nativeButton={false}>
                  {t("signIn")}
                </Button>
              </>
            )}
          </div>
          <div className="flex items-center gap-2 md:hidden">
            {session && <AvatarDropdown session={session} />}
            <AnnouncementHistoryButton />
            <CheckinRewardButton variant="mobile" authenticated={!!session} />
            <MobileHeaderMenu authMode={isPending ? "pending" : session ? "authenticated" : "guest"} surface="home" />
          </div>
        </div>
      </div>
    </header>
  );
}
