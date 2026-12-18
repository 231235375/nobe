"use client";

import { useEffect } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { Button } from "@workspace/ui/components/button";
import { AnimatedThemeToggler } from "@workspace/ui/components/animated-theme-toggler";
import Footer from "@/components/Footer";
import LanguageToggle from "@/components/LanguageToggle";
import DynamicNavigation from "@/components/DynamicNavigation";
import SiteLogo from "@/components/SiteLogo";
import MobileHeaderMenu from "@/components/MobileHeaderMenu";
import CheckinRewardButton from "@/components/CheckinRewardButton";
import AnnouncementHistoryButton from "@/components/AnnouncementHistoryButton";
import { useLanguage } from "@/components/language-provider";
import { IconArrowUpRight, IconCheck, IconSparkles, IconWand, IconLayersIntersect, IconShieldCheck, IconBolt, IconPhoto, IconScissors, IconCloud } from "@tabler/icons-react";

export default function Landing() {
  const { data: session, isPending } = authClient.useSession();
  const { t, language } = useLanguage();
  const tr = (zh: string, en: string, ja: string, ko: string, fr: string, de: string) => ({ zh, en, ja, ko, fr, de })[language];
  const actionHref = session ? "/workspace" : "/signup";

  useEffect(() => {
    let active = true;
    fetch(`/api/site-settings?lang=${language}`, { cache: "no-store" })
      .then(response => response.ok ? response.json() : null)
      .then(settings => {
        if (!active || !settings) return;
        document.title = settings.siteName?.trim() || "Nobe";
        const description = document.querySelector('meta[name="description"]');
        if (description && typeof settings.description === "string") description.setAttribute("content", settings.description);
        const keywords = document.querySelector('meta[name="keywords"]');
        if (keywords && typeof settings.keywords === "string") keywords.setAttribute("content", settings.keywords);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [language]);

  return (
    <div className="min-h-screen overflow-hidden bg-[#f7fbff] text-slate-950 dark:bg-[#071321] dark:text-white">
      <header className="sticky top-0 z-50 border-b border-sky-100/80 bg-white/85 px-4 py-2 backdrop-blur-2xl dark:border-white/10 dark:bg-[#071321]/85 sm:px-7 md:py-3">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-4">
          <Link href="/" className="shrink-0"><SiteLogo /></Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300 md:flex"><DynamicNavigation surface="home" /></nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-3 md:flex"><LanguageToggle /><AnimatedThemeToggler className="hover:cursor-pointer" /><AnnouncementHistoryButton /><CheckinRewardButton authenticated={!!session} />
              {isPending ? <div className="h-9 w-24 animate-pulse rounded-full bg-slate-100 dark:bg-white/10" /> : session ?
                <Button className="rounded-full bg-[#1976D2] px-5 text-white hover:bg-[#145fae]" render={<Link href="/workspace" />} nativeButton={false}>{t("goToApp")} <IconArrowUpRight className="ml-1 size-4" /></Button> :
                <><Button className="rounded-full bg-[#1976D2] px-5 text-white hover:bg-[#145fae]" render={<Link href="/signup" />} nativeButton={false}>{t("signUp")}</Button><Button variant="ghost" className="rounded-full" render={<Link href="/signin" />} nativeButton={false}>{t("signIn")}</Button></>}
            </div>
            <div className="flex items-center gap-2 md:hidden"><AnnouncementHistoryButton /><CheckinRewardButton variant="mobile" authenticated={!!session} /><MobileHeaderMenu authMode={isPending ? "pending" : session ? "authenticated" : "guest"} surface="home" /></div>
          </div>
        </div>
      </header>

      <main>
        <section className="relative isolate mx-auto grid min-h-[700px] max-w-[1380px] items-center gap-12 px-5 pb-20 pt-16 sm:px-8 md:grid-cols-[0.92fr_1.08fr] md:px-10 md:pb-28 md:pt-24">
          <div className="pointer-events-none absolute -left-48 top-16 -z-10 size-[520px] rounded-full bg-sky-300/25 blur-[110px] dark:bg-sky-500/10" />
          <div className="pointer-events-none absolute right-0 top-0 -z-10 size-[460px] rounded-full bg-violet-300/20 blur-[120px] dark:bg-violet-500/10" />
          <div className="relative z-10 mx-auto max-w-2xl text-center md:mx-0 md:text-left">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white/80 px-4 py-2 text-xs font-semibold tracking-wide text-[#1976D2] shadow-sm dark:border-sky-400/20 dark:bg-white/5 dark:text-sky-300"><span className="size-2 rounded-full bg-sky-500 shadow-[0_0_0_4px_rgba(56,166,245,.13)]" /> {tr("AI 图像工作室 · NOBE","AI IMAGE STUDIO · NOBE","AI画像スタジオ · NOBE","AI 이미지 스튜디오 · NOBE","STUDIO D’IMAGE IA · NOBE","KI-BILDSTUDIO · NOBE")}</div>
            <h1 className="text-balance text-[clamp(2.8rem,6vw,5.6rem)] font-semibold leading-[1.04] tracking-[-0.065em]">{t("heroTitle")}<span className="mt-2 block bg-gradient-to-r from-[#1976D2] via-[#38A6F5] to-[#A78BFA] bg-clip-text text-transparent">{tr("让创作，简单而美好。","Made beautifully simple.","美しく、シンプルに。","아름답고 간편하게.","La création, tout simplement.","Kreativität, ganz einfach.")}</span></h1>
            <p className="mx-auto mt-7 max-w-xl text-pretty text-base leading-8 text-slate-600 dark:text-slate-300 sm:text-lg md:mx-0">{t("heroDesc")}</p>
            <div className="mt-9 flex flex-col items-center gap-4 sm:flex-row sm:justify-center md:justify-start">
              <Link href={actionHref} className="inline-flex min-h-13 items-center justify-center gap-3 rounded-full bg-[#1976D2] px-7 py-4 text-sm font-semibold text-white shadow-[0_14px_34px_-14px_rgba(25,118,210,.8)] transition hover:-translate-y-0.5 hover:bg-[#145fae]">{session ? t("goToApp") : t("getStarted")}<IconArrowUpRight className="size-4" /></Link>
            </div>
            <div className="mt-11 flex flex-wrap justify-center gap-x-6 gap-y-3 text-xs font-medium text-slate-500 dark:text-slate-400 md:justify-start"><span className="flex items-center gap-2"><IconCheck className="size-4 text-sky-500" /> {tr("精准边缘","Precise edges","精密な輪郭","정밀한 가장자리","Contours précis","Präzise Kanten")}</span><span className="flex items-center gap-2"><IconCheck className="size-4 text-sky-500" /> {tr("AI 智能图层","AI-powered layers","AIレイヤー分離","AI 레이어 분리","Calques optimisés par l’IA","KI-gestützte Ebenen")}</span><span className="flex items-center gap-2"><IconCheck className="size-4 text-sky-500" /> {tr("专业级导出","Studio-quality export","スタジオ品質で書き出し","스튜디오급 내보내기","Export qualité studio","Export in Studioqualität")}</span></div>
          </div>

          <div className="relative mx-auto w-full max-w-[690px]">
            <div className="absolute inset-8 rounded-[44px] bg-gradient-to-br from-sky-300/40 via-white to-violet-300/40 blur-3xl dark:from-sky-500/20 dark:via-slate-900 dark:to-violet-500/20" />
            <div className="relative overflow-hidden rounded-[30px] border border-white/90 bg-white/90 p-3 shadow-[0_35px_100px_-42px_rgba(30,80,130,.38)] backdrop-blur-xl dark:border-white/10 dark:bg-[#102235]/90 sm:rounded-[38px] sm:p-5">
              <div className="flex items-center justify-between border-b border-slate-100 px-2 pb-4 dark:border-white/10"><div className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-rose-300"/><span className="size-2.5 rounded-full bg-amber-300"/><span className="size-2.5 rounded-full bg-emerald-300"/></div><div className="text-[11px] font-semibold tracking-[.18em] text-slate-400">{tr("NOBE 创作工作台","NOBE CREATIVE WORKSPACE","NOBEクリエイティブワークスペース","NOBE 크리에이티브 워크스페이스","ESPACE CRÉATIF NOBE","NOBE CREATIVE WORKSPACE")}</div><IconSparkles className="size-4 text-sky-500" /></div>
              <div className="grid gap-3 py-4 sm:grid-cols-[1fr_180px]">
                <div className="relative flex min-h-[310px] items-center justify-center overflow-hidden rounded-[24px] bg-[radial-gradient(circle_at_30%_20%,#f6d7c8,transparent_38%),linear-gradient(135deg,#d9edff,#eef2ff_55%,#e9ddff)] sm:min-h-[390px]">
                  <div className="absolute bottom-0 h-[46%] w-[70%] rounded-t-[48%] bg-gradient-to-br from-[#243d63] via-[#345e91] to-[#182a45] shadow-2xl"/>
                  <div className="absolute top-[14%] h-[48%] w-[34%] rounded-[48%_48%_42%_42%] bg-gradient-to-br from-[#f5c8ad] via-[#e9a98f] to-[#bb796d] shadow-xl"/>
                  <div className="absolute top-[9%] h-[23%] w-[38%] rounded-[50%_50%_28%_28%] bg-[#493846]"/>
                  <div className="absolute bottom-4 left-4 rounded-full border border-white/50 bg-white/65 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-700 backdrop-blur">{tr("原始图片","Original image","元の画像","원본 이미지","Image originale","Originalbild")}</div>
                  <div className="absolute right-4 top-4 rounded-full bg-white/85 px-3 py-1.5 text-[10px] font-semibold text-slate-700 shadow-sm">{tr("AI 优化","AI enhanced","AI補正済み","AI 향상","Optimisé par IA","KI-optimiert")}</div>
                </div>
                <div className="flex flex-col gap-3">
                  <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/5"><p className="text-[10px] font-semibold tracking-widest text-slate-400">{tr("处理中","PROCESSING","処理中","처리 중","TRAITEMENT","VERARBEITUNG")}</p><div className="mt-3 flex items-center gap-2 text-sm font-semibold"><span className="grid size-8 place-items-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-400/15"><IconWand className="size-4"/></span>{tr("智能抠图","Smart cutout","スマート切り抜き","스마트 배경 제거","Détourage intelligent","Intelligente Freistellung")}</div><div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10"><div className="h-full w-[82%] rounded-full bg-gradient-to-r from-[#38A6F5] to-[#A78BFA]"/></div><p className="mt-2 text-[11px] text-slate-400">{tr("正在优化细节…","Refining fine details…","細部を調整中…","세부 사항 다듬는 중…","Affinage des détails…","Feine Details werden optimiert…")}</p></div>
                  <div className="flex-1 rounded-2xl border border-slate-100 p-4 dark:border-white/10"><p className="text-[10px] font-semibold tracking-widest text-slate-400">{tr("功能","CAPABILITIES","機能","기능","FONCTIONNALITÉS","FUNKTIONEN")}</p><div className="mt-4 space-y-4 text-xs font-medium text-slate-600 dark:text-slate-300"><div className="flex items-center gap-2"><IconScissors className="size-4 text-sky-500"/> {tr("精准移除背景","Precise background removal","高精度な背景除去","정밀한 배경 제거","Suppression précise de l’arrière-plan","Präzise Hintergrundentfernung")}</div><div className="flex items-center gap-2"><IconLayersIntersect className="size-4 text-violet-500"/> {tr("多图层拆分","Multi-layer separation","複数レイヤー分離","다중 레이어 분리","Séparation multicouche","Mehrschichtige Trennung")}</div><div className="flex items-center gap-2"><IconShieldCheck className="size-4 text-sky-500"/> {tr("保留细节","Detail preservation","ディテールを保持","세부 묘사 보존","Préservation des détails","Details bewahren")}</div><div className="flex items-center gap-2"><IconCloud className="size-4 text-violet-500"/> {tr("云端历史记录","Cloud history","クラウド履歴","클라우드 기록","Historique cloud","Cloud-Verlauf")}</div></div></div>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#f3f8fd] px-4 py-3 dark:bg-white/5"><div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300"><IconPhoto className="size-4 text-sky-500"/> {tr("透明 PNG","Transparent PNG","透過PNG","투명 PNG","PNG transparent","Transparentes PNG")} <span className="text-slate-400">·</span> {tr("高清输出","High resolution","高解像度","고해상도","Haute résolution","Hohe Auflösung")}</div><span className="rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">{tr("可导出","READY TO EXPORT","書き出し可能","내보내기 준비 완료","PRÊT À EXPORTER","EXPORTBEREIT")}</span></div>
            </div>
            <div className="absolute -bottom-6 -left-5 hidden rounded-2xl border border-white bg-white px-4 py-3 shadow-xl dark:border-white/10 dark:bg-[#102235] sm:block"><div className="flex items-center gap-2 text-xs font-semibold"><IconBolt className="size-4 text-sky-500"/> {tr("为创作者而设计","Built for creators","クリエイターのために","크리에이터를 위해","Pensé pour les créateurs","Für Kreative entwickelt")}</div><p className="mt-1 text-[10px] text-slate-400">{tr("一个工作室，更多可能。","One studio. More possibilities.","ひとつのスタジオから、広がる可能性。","하나의 스튜디오, 더 많은 가능성.","Un studio, mille possibilités.","Ein Studio. Mehr Möglichkeiten.")}</p></div>
          </div>
        </section>

        <section id="features" className="border-y border-sky-100 bg-white/75 px-5 py-20 dark:border-white/10 dark:bg-white/[0.025] sm:px-8 md:py-28">
          <div className="mx-auto max-w-[1240px]"><div className="mx-auto mb-14 max-w-2xl text-center"><p className="mb-4 text-xs font-bold uppercase tracking-[.24em] text-[#1976D2]">{tr("更智能的创作流程","A smarter creative workflow","よりスマートな制作フロー","더 스마트한 제작 워크플로","Un flux créatif plus intelligent","Ein intelligenterer Kreativ-Workflow")}</p><h2 className="text-3xl font-semibold tracking-tight sm:text-5xl">{t("features")}</h2><p className="mt-5 text-base leading-7 text-slate-500 dark:text-slate-400">{tr("在一个专注的工作空间中，完成干净、可直接使用的专业图像。","Everything you need to create clean, production-ready images in one focused workspace.","ひとつのワークスペースで、すぐに使える高品質な画像を作成できます。","하나의 작업 공간에서 바로 사용할 수 있는 깔끔한 고품질 이미지를 만드세요.","Tout le nécessaire pour créer des images propres et prêtes à l’emploi dans un espace dédié.","Alles für saubere, produktionsfertige Bilder an einem zentralen Ort.")}</p></div>
            <div className="grid gap-4 md:grid-cols-3">
              {[[IconScissors,t("pixelTitle"),t("pixelDesc"),"sky"],[IconLayersIntersect,t("autoTitle"),t("autoDesc"),"violet"],[IconCloud,t("cloudTitle"),t("cloudDesc"),"blue"]].map(([Icon,title,desc,tone]: any,i:number)=><article key={i} className="group rounded-[28px] border border-slate-200/80 bg-white p-7 shadow-[0_8px_35px_-28px_rgba(30,80,130,.35)] transition hover:-translate-y-1 hover:border-sky-200 hover:shadow-xl dark:border-white/10 dark:bg-white/[0.035] sm:p-9"><div className={`mb-9 grid size-12 place-items-center rounded-2xl ${tone==="violet"?"bg-violet-100 text-violet-600 dark:bg-violet-400/10 dark:text-violet-300":"bg-sky-100 text-sky-600 dark:bg-sky-400/10 dark:text-sky-300"}`}><Icon size={23}/></div><h3 className="text-xl font-semibold">{title}</h3><p className="mt-3 text-sm leading-7 text-slate-500 dark:text-slate-400">{desc}</p></article>)}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="px-5 py-20 sm:px-8 md:py-28"><div className="mx-auto max-w-[1240px]"><div className="mb-12 flex flex-col gap-4 md:flex-row md:items-end md:justify-between"><div><p className="mb-4 text-xs font-bold uppercase tracking-[.24em] text-[#1976D2]">{tr("简约而高效","Simple by design","シンプルな設計","단순함을 담은 설계","La simplicité par conception","Einfach im Design")}</p><h2 className="text-3xl font-semibold tracking-tight sm:text-5xl">{t("howItWorks")}</h2></div><p className="max-w-md text-sm leading-7 text-slate-500 dark:text-slate-400">{tr("从上传图片到获得精致成品，每一步都清晰简单。","A clear, guided workflow from the first image to a polished final result.","最初の画像から完成品まで、わかりやすくスムーズに進められます。","첫 이미지부터 완성된 결과까지 명확하고 간편한 흐름을 제공합니다.","Un parcours guidé, de la première image au résultat final soigné.","Ein klarer, geführter Ablauf vom ersten Bild bis zum fertigen Ergebnis.")}</p></div><div className="grid gap-4 md:grid-cols-3">{[[t("step1"),t("upload"),t("uploadDesc")],[t("step2"),t("process"),t("processDesc")],[t("step3"),t("download"),t("downloadDesc")]].map(([step,title,desc],i)=><div key={step} className="rounded-[26px] border border-slate-200 bg-white p-7 dark:border-white/10 dark:bg-white/[0.035] sm:p-9"><div className="mb-10 flex items-center justify-between"><span className="text-xs font-bold tracking-widest text-[#1976D2]">0{i+1} / {step}</span><span className="text-3xl font-light text-sky-200 dark:text-sky-900">0{i+1}</span></div><h3 className="text-2xl font-semibold">{title}</h3><p className="mt-3 text-sm leading-7 text-slate-500 dark:text-slate-400">{desc}</p></div>)}</div></div></section>

        <section className="px-5 pb-20 sm:px-8 md:pb-28"><div className="relative mx-auto max-w-[1240px] overflow-hidden rounded-[34px] bg-gradient-to-br from-[#1265b7] via-[#258fe0] to-[#8b79d9] px-6 py-16 text-center text-white shadow-[0_35px_90px_-40px_rgba(25,118,210,.75)] sm:px-12 sm:py-20"><div className="pointer-events-none absolute -right-20 -top-28 size-80 rounded-full border border-white/15"/><div className="pointer-events-none absolute -bottom-40 left-10 size-96 rounded-full border border-white/10"/><p className="mb-5 text-xs font-bold uppercase tracking-[.24em] text-white/70">{tr("让每张图片都能直接使用","Make every image ready to use","すべての画像をすぐ使える状態に","모든 이미지를 바로 사용할 수 있게","Chaque image prête à l’emploi","Jedes Bild sofort einsatzbereit")}</p><h2 className="mx-auto max-w-3xl text-balance text-3xl font-semibold tracking-tight sm:text-5xl">{t("ready")}</h2><p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-white/75 sm:text-lg">{t("readyDesc")}</p><Link href={actionHref} className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-7 py-4 text-sm font-semibold text-[#14558A] shadow-lg transition hover:-translate-y-0.5">{session?t("goToApp"):t("getStartedFree")}<IconArrowUpRight className="size-4"/></Link></div></section>
      </main>
      <Footer />
    </div>
  );
}
