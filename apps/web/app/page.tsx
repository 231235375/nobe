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
                    render={<Link href="/workspace" />}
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

      <main className="w-full overflow-hidden">
        <section className="relative mx-auto grid min-h-[680px] w-full max-w-7xl items-center gap-12 px-5 pb-20 pt-20 sm:px-8 md:min-h-[720px] md:grid-cols-[1.02fr_0.98fr] md:gap-8 md:px-10 md:pb-28 md:pt-24">
          <div className="relative z-10 mx-auto w-full max-w-2xl -translate-y-8 text-center md:mx-0 md:text-left">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.06] px-4 py-2 text-xs font-semibold tracking-wide text-primary sm:text-sm">
              <IconSparkles size={16} stroke={1.8} />
              <span>NOBE · AI IMAGE WORKSPACE</span>
            </div>
            <h1 className="text-balance text-5xl font-semibold leading-[1.08] tracking-[-0.055em] text-foreground sm:text-6xl md:text-7xl lg:text-[76px]">
              {t("heroTitle")}
            </h1>
            <p className="mx-auto mt-7 max-w-xl text-pretty text-base leading-8 text-muted-foreground sm:text-lg md:mx-0 md:text-xl">
              {t("heroDesc")}
            </p>
            <div className="mt-9 flex flex-col items-center gap-4 sm:flex-row sm:justify-center md:justify-start">
              <Link href={session ? "/workspace" : "/signup"}>
                <InteractiveHoverButton className="min-w-48">
                  {session ? t("goToApp") : t("getStarted")}
                </InteractiveHoverButton>
              </Link>
              <span className="text-sm text-muted-foreground">{t("noCard")}</span>
            </div>
            <div className="mt-12 flex flex-wrap items-center justify-center gap-x-7 gap-y-3 text-xs font-medium tracking-wide text-muted-foreground md:justify-start">
              <span className="inline-flex items-center gap-2"><IconCrosshair size={16} className="text-primary" />{t("pixelTitle")}</span>
              <span className="inline-flex items-center gap-2"><IconSparkles size={16} className="text-primary" />{t("autoTitle")}</span>
              <span className="inline-flex items-center gap-2"><IconCloud size={16} className="text-primary" />{t("cloudTitle")}</span>
            </div>
          </div>

          <div className="relative mx-auto flex h-[390px] w-full max-w-[560px] items-center justify-center sm:h-[500px] md:h-[550px]">
            <div className="absolute inset-x-8 inset-y-10 rounded-[42px] bg-gradient-to-br from-violet-200/70 via-sky-100/70 to-orange-100/70 blur-2xl dark:from-violet-950/50 dark:via-sky-950/40 dark:to-orange-950/30" />
            <div className="absolute left-1 top-12 hidden h-32 w-32 rounded-full border border-primary/10 sm:block" />
            <div className="absolute bottom-8 right-2 h-24 w-24 rounded-full border border-primary/15" />
            <div className="relative z-10 grid w-full grid-cols-2 gap-3 sm:gap-5">
              <div className="relative mt-12 overflow-hidden rounded-[28px] border border-white/70 bg-white p-2 shadow-[0_24px_70px_-28px_rgba(24,24,40,0.32)] dark:border-white/10 dark:bg-zinc-900 sm:mt-16 sm:rounded-[34px] sm:p-3">
                <div className="relative flex aspect-[4/5] items-center justify-center overflow-hidden rounded-[21px] bg-gradient-to-br from-[#f5c6a5] via-[#e9a5a7] to-[#9b9ee7] sm:rounded-[26px]">
                  <div className="absolute -left-8 top-8 h-40 w-40 rounded-full bg-orange-200/60 blur-2xl" />
                  <div className="absolute -right-8 bottom-0 h-48 w-40 rounded-full bg-indigo-300/70 blur-2xl" />
                  <svg viewBox="0 0 260 330" className="relative h-[88%] w-[88%] drop-shadow-[0_18px_18px_rgba(40,30,50,0.18)]" aria-hidden="true">
                    <path d="M38 330c5-72 30-112 70-125 15-5 29-8 43-8s28 3 43 8c40 13 63 53 68 125H38Z" fill="#303047"/>
                    <path d="M95 214c10-24 15-42 15-61h40c0 19 5 37 15 61l-35 34-35-34Z" fill="#d89b7c"/>
                    <path d="M75 112c0-54 30-88 73-88 45 0 70 34 70 89v37c0 47-30 79-71 79s-72-32-72-79v-38Z" fill="#5b3540"/>
                    <path d="M91 126c0-39 21-62 55-62 35 0 55 23 55 62v27c0 39-22 66-55 66-33 0-55-27-55-66v-27Z" fill="#e8b394"/>
                    <path d="M82 126c-7-49 12-91 57-99 41-7 79 19 84 67-16-13-33-19-54-18-26 1-45 14-62 30-8 8-16 15-25 20Z" fill="#50313c"/>
                    <path d="M106 143c8-5 16-5 23 0M158 143c8-5 16-5 23 0" stroke="#593b3d" strokeWidth="4" strokeLinecap="round" fill="none"/>
                    <path d="M137 150l-5 22 11 2" stroke="#c7836c" strokeWidth="3" strokeLinecap="round" fill="none"/>
                    <path d="M124 188c9 7 20 7 29 0" stroke="#a9575c" strokeWidth="4" strokeLinecap="round" fill="none"/>
                    <path d="M78 118c-11 26-9 65 2 88-19-10-30-35-26-63 3-24 12-44 24-55ZM206 116c15 27 17 61 5 88 19-11 29-36 24-62-4-22-14-39-29-50Z" fill="#50313c"/>
                  </svg>
                  <span className="absolute bottom-4 left-4 rounded-full bg-black/20 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur">Original</span>
                </div>
              </div>
              <div className="relative mb-12 overflow-hidden rounded-[28px] border border-white/70 bg-white p-2 shadow-[0_24px_70px_-28px_rgba(24,24,40,0.32)] dark:border-white/10 dark:bg-zinc-900 sm:mb-16 sm:rounded-[34px] sm:p-3">
                <div className="relative flex aspect-[4/5] items-center justify-center overflow-hidden rounded-[21px] bg-[linear-gradient(45deg,#e8e8ed_25%,transparent_25%),linear-gradient(-45deg,#e8e8ed_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#e8e8ed_75%),linear-gradient(-45deg,transparent_75%,#e8e8ed_75%)] bg-[length:22px_22px] bg-[position:0_0,0_11px,11px_-11px,-11px_0] dark:bg-[linear-gradient(45deg,#303038_25%,transparent_25%),linear-gradient(-45deg,#303038_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#303038_75%),linear-gradient(-45deg,transparent_75%,#303038_75%)]">
                  <svg viewBox="0 0 260 330" className="h-[88%] w-[88%] drop-shadow-[0_18px_18px_rgba(40,30,50,0.16)]" aria-hidden="true">
                    <path d="M38 330c5-72 30-112 70-125 15-5 29-8 43-8s28 3 43 8c40 13 63 53 68 125H38Z" fill="#303047"/>
                    <path d="M95 214c10-24 15-42 15-61h40c0 19 5 37 15 61l-35 34-35-34Z" fill="#d89b7c"/>
                    <path d="M75 112c0-54 30-88 73-88 45 0 70 34 70 89v37c0 47-30 79-71 79s-72-32-72-79v-38Z" fill="#5b3540"/>
                    <path d="M91 126c0-39 21-62 55-62 35 0 55 23 55 62v27c0 39-22 66-55 66-33 0-55-27-55-66v-27Z" fill="#e8b394"/>
                    <path d="M82 126c-7-49 12-91 57-99 41-7 79 19 84 67-16-13-33-19-54-18-26 1-45 14-62 30-8 8-16 15-25 20Z" fill="#50313c"/>
                    <path d="M106 143c8-5 16-5 23 0M158 143c8-5 16-5 23 0" stroke="#593b3d" strokeWidth="4" strokeLinecap="round" fill="none"/>
                    <path d="M137 150l-5 22 11 2" stroke="#c7836c" strokeWidth="3" strokeLinecap="round" fill="none"/>
                    <path d="M124 188c9 7 20 7 29 0" stroke="#a9575c" strokeWidth="4" strokeLinecap="round" fill="none"/>
                    <path d="M78 118c-11 26-9 65 2 88-19-10-30-35-26-63 3-24 12-44 24-55ZM206 116c15 27 17 61 5 88 19-11 29-36 24-62-4-22-14-39-29-50Z" fill="#50313c"/>
                  </svg>
                  <span className="absolute bottom-4 left-4 rounded-full bg-primary px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white shadow-lg">Transparent PNG</span>
                </div>
              </div>
            </div>
            <div className="absolute left-1/2 top-1/2 z-20 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full border border-white/80 bg-white/95 px-4 py-3 text-xs font-semibold text-zinc-800 shadow-xl dark:border-zinc-700 dark:bg-zinc-900 dark:text-white sm:px-5 sm:py-3.5">
              <IconSparkles size={17} className="text-primary" />
              AI Background Removal
            </div>
            <div className="absolute -bottom-1 left-3 z-20 rounded-2xl border border-border/70 bg-background/95 px-4 py-3 shadow-lg backdrop-blur sm:left-0">
              <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Precision</div>
              <div className="mt-1 text-sm font-semibold">Fine edge details</div>
            </div>
          </div>
        </section>

        <section className="border-y border-border/60 bg-muted/30 px-5 py-7 sm:px-8">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-12 gap-y-4 text-center text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground sm:justify-between">
            <span>Precision-first AI</span>
            <span>Fine hair & edges</span>
            <span>Transparent PNG</span>
            <span>Fast cloud workflow</span>
          </div>
        </section>

        <section id="features" className="mx-auto w-full max-w-7xl scroll-mt-24 px-5 py-24 sm:px-8 md:px-10 md:py-32">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.22em] text-primary">Designed for better images</p>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-5xl">{t("features")}</h2>
            <p className="mt-5 text-base leading-7 text-muted-foreground sm:text-lg">A focused workspace for clean cutouts, natural edges, and dependable results.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <article className="group rounded-[28px] border border-border/70 bg-card p-7 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-9">
              <div className="mb-10 flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-600 dark:text-violet-300"><IconCrosshair size={25} stroke={1.7} /></div>
              <h3 className="text-xl font-semibold tracking-tight">{t("pixelTitle")}</h3>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">{t("pixelDesc")}</p>
            </article>
            <article className="group rounded-[28px] border border-border/70 bg-card p-7 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-9">
              <div className="mb-10 flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-600 dark:text-sky-300"><IconSparkles size={25} stroke={1.7} /></div>
              <h3 className="text-xl font-semibold tracking-tight">{t("autoTitle")}</h3>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">{t("autoDesc")}</p>
            </article>
            <article className="group rounded-[28px] border border-border/70 bg-card p-7 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-9">
              <div className="mb-10 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"><IconCloud size={25} stroke={1.7} /></div>
              <h3 className="text-xl font-semibold tracking-tight">{t("cloudTitle")}</h3>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">{t("cloudDesc")}</p>
            </article>
          </div>
        </section>

        <section id="how-it-works" className="w-full scroll-mt-24 bg-[#111318] px-5 py-24 text-white sm:px-8 md:py-28">
          <div className="mx-auto max-w-7xl">
            <div className="mb-14 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="mb-4 text-xs font-bold uppercase tracking-[0.22em] text-violet-300">A simple workflow</p>
                <h2 className="text-3xl font-semibold tracking-tight sm:text-5xl">{t("howItWorks")}</h2>
              </div>
              <p className="max-w-md text-sm leading-7 text-zinc-400 sm:text-base">From upload to a clean, transparent image in just a few moments.</p>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <article className="rounded-[26px] border border-white/10 bg-white/[0.045] p-7 sm:p-9">
                <div className="mb-10 flex items-center justify-between"><span className="text-sm font-semibold text-violet-300">01 / {t("step1")}</span><IconUpload size={25} className="text-zinc-400" /></div>
                <h3 className="text-2xl font-semibold">{t("upload")}</h3>
                <p className="mt-3 text-sm leading-7 text-zinc-400">{t("uploadDesc")}</p>
              </article>
              <article className="rounded-[26px] border border-white/10 bg-white/[0.045] p-7 sm:p-9">
                <div className="mb-10 flex items-center justify-between"><span className="text-sm font-semibold text-violet-300">02 / {t("step2")}</span><IconTournament size={25} className="text-zinc-400" /></div>
                <h3 className="text-2xl font-semibold">{t("process")}</h3>
                <p className="mt-3 text-sm leading-7 text-zinc-400">{t("processDesc")}</p>
              </article>
              <article className="rounded-[26px] border border-white/10 bg-white/[0.045] p-7 sm:p-9">
                <div className="mb-10 flex items-center justify-between"><span className="text-sm font-semibold text-violet-300">03 / {t("step3")}</span><IconDownload size={25} className="text-zinc-400" /></div>
                <h3 className="text-2xl font-semibold">{t("download")}</h3>
                <p className="mt-3 text-sm leading-7 text-zinc-400">{t("downloadDesc")}</p>
              </article>
            </div>
          </div>
        </section>

        <section className="mx-auto flex w-full max-w-7xl flex-col items-center px-5 py-24 text-center sm:px-8 md:py-32">
          <div className="w-full rounded-[32px] bg-gradient-to-br from-violet-600 via-indigo-600 to-blue-600 px-6 py-16 text-white shadow-[0_30px_90px_-40px_rgba(79,70,229,0.65)] sm:px-12 sm:py-20">
            <p className="mb-5 text-xs font-bold uppercase tracking-[0.22em] text-white/70">Make every image ready to use</p>
            <h2 className="mx-auto max-w-3xl text-balance text-3xl font-semibold tracking-tight sm:text-5xl">{t("ready")}</h2>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-white/75 sm:text-lg">{t("readyDesc")}</p>
            <Link href={session ? "/workspace" : "/signup"} className="mt-8 inline-flex">
              <span className="rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-zinc-900 transition-transform hover:scale-[1.03]">{session ? t("goToApp") : t("getStartedFree")}</span>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
