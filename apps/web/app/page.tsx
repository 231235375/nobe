"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { Button } from "@workspace/ui/components/button";
import { AnimatedThemeToggler } from "@workspace/ui/components/animated-theme-toggler";
import { InteractiveHoverButton } from "@workspace/ui/components/interactive-hover-button";
import Footer from "@/components/Footer";
import LanguageToggle from "@/components/LanguageToggle";
import DynamicNavigation from "@/components/DynamicNavigation";
import SiteLogo from "@/components/SiteLogo";
import MobileHeaderMenu from "@/components/MobileHeaderMenu";
import { useLanguage } from "@/components/language-provider";
import {
  IconDownload,
  IconCrosshair,
  IconSparkles,
  IconCloud,
  IconUpload,
  IconTournament,
} from "@tabler/icons-react";

export default function Landing() {
  const { data: session, isPending } = authClient.useSession();
  const { t } = useLanguage();

  return (
    <>
      <header className="sticky top-0 z-50 w-full px-3 sm:px-6 md:px-10 py-2 md:py-4 border-b bg-background/80 backdrop-blur-md">
        <div className="flex justify-center items-center w-full">
          <div className="flex justify-between items-center gap-3 w-full max-w-6xl">
            <Link
              href="/"
              className="flex justify-between items-center gap-2 hover:opacity-90"
            >
              <SiteLogo />
            </Link>

            <nav className="hidden md:flex items-center gap-5 lg:gap-8 text-sm lg:text-base font-medium text-muted-foreground">
              <DynamicNavigation surface="home" />
              <Link
                href="#features"
                className="hover:text-foreground transition-colors"
              >
                {t("features")}
              </Link>
              <Link
                href="#how-it-works"
                className="hover:text-foreground transition-colors"
              >
                {t("howItWorks")}
              </Link>
            </nav>

            <div className="flex items-center gap-2">
              <div className="hidden md:flex items-center justify-center gap-3">
                <LanguageToggle />
                <AnimatedThemeToggler className="hover:cursor-pointer" />
                {isPending ? (
                  <div className="w-24 h-9 bg-muted/40 rounded-full animate-pulse" />
                ) : session ? (
                  <Button
                    variant="default"
                    size="default"
                    className="px-4 rounded-full cursor-pointer"
                    render={<Link href="/app" />}
                    nativeButton={false}
                  >
                    {t("goToApp")}
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="default"
                      size="default"
                      className="px-4 rounded-full cursor-pointer"
                      render={<Link href="/signup" />}
                      nativeButton={false}
                    >
                      {t("signUp")}
                    </Button>
                    <Button
                      variant="secondary"
                      size="default"
                      className="px-4 rounded-full cursor-pointer"
                      render={<Link href="/signin" />}
                      nativeButton={false}
                    >
                      {t("signIn")}
                    </Button>
                  </>
                )}
              </div>
              <MobileHeaderMenu authMode={isPending ? "pending" : session ? "authenticated" : "guest"} surface="home" />
            </div>
          </div>
        </div>
      </header>

      <main className="flex flex-col justify-center items-center">
        <section className="flex flex-col justify-center items-center h-[calc(100vh-70px)] w-full max-w-4xl">
          <h2 className="text-3xl sm:text-6xl font-bold mt-4">
            {t("heroTitle")}
          </h2>
          <p className="text-center text-lg sm:text-xl font-semibold mt-6 text-gray-600 dark:text-gray-400">
            {t("heroDesc")} <br />
            {t("noCard")}
          </p>
          <Link href={session ? "/app" : "/signup"}>
            <InteractiveHoverButton className="mt-10">
              {session ? t("goToApp") : t("getStarted")}
            </InteractiveHoverButton>
          </Link>
        </section>

        <section
          id="features"
          className="flex flex-col items-center w-full max-w-5xl pt-5 pb-40 scroll-mt-20"
        >
          <h2 className="text-3xl font-bold mb-6">{t("features")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full">
            <div className="flex flex-col items-center text-center gap-3 p-6">
              <IconCrosshair size={40} className="text-primary" />
              <h3 className="text-xl font-semibold">{t("pixelTitle")}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {t("pixelDesc")}
              </p>
            </div>
            <div className="flex flex-col items-center text-center gap-3 p-6">
              <IconSparkles size={40} className="text-primary" />
              <h3 className="text-xl font-semibold">{t("autoTitle")}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {t("autoDesc")}
              </p>
            </div>
            <div className="flex flex-col items-center text-center gap-3 p-6">
              <IconCloud size={40} className="text-primary" />
              <h3 className="text-xl font-semibold">{t("cloudTitle")}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {t("cloudDesc")}
              </p>
            </div>
          </div>
        </section>

        <section
          id="how-it-works"
          className="flex flex-col items-center w-full max-w-5xl pt-10 pb-40 scroll-mt-20"
        >
          <h2 className="text-3xl font-bold mb-6">{t("howItWorks")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full">
            <div className="flex flex-col items-center text-center gap-3 p-6">
              <div className="flex items-center justify-center w-14 h-14 rounded-full bg-primary/10 text-primary mb-2">
                <IconUpload size={28} />
              </div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("step1")}
              </p>
              <h3 className="text-lg font-semibold">{t("upload")}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {t("uploadDesc")}
              </p>
            </div>
            <div className="flex flex-col items-center text-center gap-3 p-6">
              <div className="flex items-center justify-center w-14 h-14 rounded-full bg-primary/10 text-primary mb-2">
                <IconTournament size={28} />
              </div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("step2")}
              </p>
              <h3 className="text-lg font-semibold">{t("process")}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {t("processDesc")}
              </p>
            </div>
            <div className="flex flex-col items-center text-center gap-3 p-6">
              <div className="flex items-center justify-center w-14 h-14 rounded-full bg-primary/10 text-primary mb-2">
                <IconDownload size={28} />
              </div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t("step3")}
              </p>
              <h3 className="text-lg font-semibold">{t("download")}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {t("downloadDesc")}
              </p>
            </div>
          </div>
        </section>

        <section className="flex flex-col items-center w-full max-w-3xl pt-10 pb-30 text-center">
          <h2 className="text-3xl font-bold mb-4">
            {t("ready")}
          </h2>
          <p className="text-lg text-gray-600 dark:text-gray-400 mb-8">
            {t("readyDesc")}
          </p>
          <Link href={session ? "/app" : "/signup"}>
            <InteractiveHoverButton className="mt-10">
              {session ? t("goToApp") : t("getStartedFree")}
            </InteractiveHoverButton>
          </Link>
        </section>
      </main>

      <Footer />
    </>
  );
}
