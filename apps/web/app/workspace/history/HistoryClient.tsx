"use client";

import axios from "axios";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@workspace/ui/components/button";
import { AnimatedThemeToggler } from "@workspace/ui/components/animated-theme-toggler";
import AvatarDropdown from "@/components/AvatarDropdown";
import LanguageToggle from "@/components/LanguageToggle";
import MobileHeaderMenu from "@/components/MobileHeaderMenu";
import DynamicNavigation from "@/components/DynamicNavigation";
import SiteLogo from "@/components/SiteLogo";
import AnnouncementHistoryButton from "@/components/AnnouncementHistoryButton";
import CheckinRewardButton from "@/components/CheckinRewardButton";
import Footer from "@/components/Footer";
import HistoryCard from "@/app/workspace/_components/HistoryCard";
import { IconArrowLeft, IconCpu, IconHistory, IconLoader, IconSparkles, IconTrash, IconVideo, IconPhoto } from "@tabler/icons-react";

type HistoryItem = {
  id: string;
  originalName: string;
  sourceUrl: string;
  resultUrl: string;
  createdAt: string;
  expiresAt: string;
  layers?: { url: string; label: string }[];
};

export default function WorkspaceHistoryPage() {
  const router = useRouter();
  const { t, language } = useLanguage();
  const { data: session, isPending } = authClient.useSession();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingAll, setDeletingAll] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [briaApiEnabled, setBriaApiEnabled] = useState(true);
  const [nanoApiEnabled, setNanoApiEnabled] = useState(true);
  const [videoApiEnabled, setVideoApiEnabled] = useState(false);
  const [showOriginalMap, setShowOriginalMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!isPending && !session) router.replace("/signin");
  }, [isPending, session, router]);

  useEffect(() => {
    if (!session) return;
    let active = true;
    axios.get("/api/history").then((res) => {
      if (active) setHistory(Array.isArray(res.data.images) ? res.data.images : []);
    }).catch((error) => {
      console.error("Failed to fetch history:", error);
    }).finally(() => {
      if (active) setLoading(false);
    });
    axios.get(`/api/account/points?lang=${language}`).then((response) => {
      if (!active) return;
      setBriaApiEnabled(response.data.briaApiEnabled !== false);
      setNanoApiEnabled(response.data.nanoApiEnabled !== false);
      setVideoApiEnabled(response.data.videoApiEnabled === true);
    }).catch(() => { if (active) { setBriaApiEnabled(false); setNanoApiEnabled(false); setVideoApiEnabled(false); } });
    fetch("/api/admin/check", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : { isAdmin: false })
      .then((result: { isAdmin?: boolean }) => { if (active) setIsAdmin(result.isAdmin === true); })
      .catch(() => { if (active) setIsAdmin(false); });
    return () => { active = false; };
  }, [session]);

  useEffect(() => {
    fetch(`/api/site-settings?lang=${language}`, { cache: "no-store" })
      .then((response) => response.ok ? response.json() : { siteName: "Nobe" })
      .then((settings: { siteName?: string }) => {
        document.title = `${language === "zh" ? "处理历史" : "Processing history"} - ${settings.siteName?.trim() || "Nobe"}`;
      }).catch(() => {
        document.title = `${language === "zh" ? "处理历史" : "Processing history"} - Nobe`;
      });
  }, [language]);

  const deleteHistoryItem = async (id: string) => {
    try {
      await axios.delete(`/api/history?id=${encodeURIComponent(id)}`);
      setHistory((items) => items.filter((item) => item.id !== id));
    } catch (error) {
      console.error("Failed to delete history item:", error);
      window.alert(language === "zh" ? "删除失败，请稍后重试。" : "Could not delete this item. Please try again.");
    }
  };

  const deleteAllHistory = async () => {
    if (!window.confirm(language === "zh" ? "确定删除全部处理历史吗？此操作无法撤销。" : "Delete all processing history? This cannot be undone.")) return;
    setDeletingAll(true);
    try {
      const response = await axios.delete("/api/history?all=true");
      setHistory([]);
      if (response.data?.failedCount > 0) {
        window.alert(language === "zh" ? `已删除 ${response.data.deletedCount} 项，${response.data.failedCount} 项删除失败。` : `Deleted ${response.data.deletedCount}; ${response.data.failedCount} failed.`);
      }
    } catch (error) {
      console.error("Failed to delete all history:", error);
      window.alert(language === "zh" ? "删除失败，请稍后重试。" : "Could not delete history. Please try again.");
    } finally {
      setDeletingAll(false);
    }
  };

  if (isPending || !session) {
    return <main className="min-h-screen animate-pulse bg-[#f4f7fb] p-6 dark:bg-[#071321]"><div className="mx-auto max-w-6xl"><div className="h-12 rounded-xl bg-slate-200/70 dark:bg-white/10"/><div className="mt-8 h-80 rounded-3xl bg-slate-200/70 dark:bg-white/10"/></div></main>;
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900 dark:bg-[#071321] dark:text-slate-100">
      <header className="sticky top-0 z-[100] w-full border-b border-sky-100/80 bg-white/95 px-4 py-3 shadow-[0_10px_35px_-28px_rgba(25,118,210,.45)] backdrop-blur-2xl dark:border-white/10 dark:bg-[#081827]/95 sm:px-7">
        <div className="mx-auto flex w-full max-w-[1380px] items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 hover:opacity-90"><SiteLogo /></Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-3 xl:flex">
              <DynamicNavigation surface="app" />
              <LanguageToggle />
              <AnimatedThemeToggler className="hover:cursor-pointer" />
              <AnnouncementHistoryButton />
              <CheckinRewardButton authenticated />
            </div>
            <AvatarDropdown session={session} />
            <AnnouncementHistoryButton />
            <CheckinRewardButton variant="mobile" authenticated />
            <MobileHeaderMenu authMode="authenticated" surface="app" isAdmin={isAdmin} />
          </div>
        </div>
      </header>

      <div className="mx-auto flex min-h-[calc(100vh-64px)] w-full max-w-[1380px]">
        <aside className="sticky top-[84px] hidden h-[calc(100vh-84px)] w-[224px] shrink-0 flex-col items-stretch justify-start border-r border-slate-200/70 px-3 py-5 dark:border-white/10 xl:flex">
          <p className="mb-2 px-3 text-[10px] font-bold tracking-[.18em] text-slate-400">{t("workspaceLabel")}</p>
          <Link href="/workspace" className="mb-1 flex w-full items-center gap-3 rounded-xl px-2.5 py-3 text-sm font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white"><IconSparkles size={19}/><span>{t("workspaceTitle")}</span></Link>
          <p className="mb-2 mt-5 px-3 text-[10px] font-bold tracking-[.18em] text-slate-400">{t("aiTools")}</p>
          {(briaApiEnabled || nanoApiEnabled) && <Link href="/workspace/cutout" className="mb-1 flex w-full items-center gap-3 rounded-xl px-2.5 py-3 text-sm font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white"><IconCpu size={19}/><span>{language === "zh" ? "智能抠图" : "Smart cutout"}</span></Link>}
          {videoApiEnabled && <Link href="/workspace?tool=video" className="mb-1 flex w-full items-center gap-3 rounded-xl px-2.5 py-3 text-sm font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white"><IconVideo size={19}/><span>{language === "zh" ? "图生视频" : "Image to video"}</span></Link>}
          <Link href="/workspace/ecommerce" className="mb-1 flex w-full items-center gap-3 rounded-xl px-2.5 py-3 text-sm font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white"><IconPhoto size={19}/><span>{language === "zh" ? "电商创作" : "E-commerce"}</span></Link>
          <Link href="/workspace/history" aria-current="page" className="mb-1 flex w-full items-center gap-3 rounded-xl bg-sky-100 px-2.5 py-3 text-sm font-semibold text-sky-800 dark:bg-sky-400/20 dark:text-sky-200"><IconHistory size={19}/><span>{t("history")}</span></Link>
        </aside>
        <main className="min-w-0 min-h-[calc(100vh-64px)] flex-1 px-4 pb-28 pt-7 sm:px-7 xl:px-10">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="grid size-11 place-items-center rounded-2xl bg-sky-100 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300"><IconHistory size={23}/></div>
            <div><h1 className="text-2xl font-semibold tracking-tight">{language === "zh" ? "处理历史" : "Processing history"}</h1><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{language === "zh" ? `共保存 ${history.length} 项生成内容` : `${history.length} saved items`}</p></div>
          </div>
          <div className="flex items-center gap-2">
            {history.length > 0 && <Button variant="ghost" size="sm" disabled={deletingAll} onClick={deleteAllHistory} className="text-rose-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-400/10">{deletingAll ? <IconLoader className="size-4 animate-spin"/> : <IconTrash className="size-4"/>}{t("deleteAll")}</Button>}
            <Button variant="outline" size="sm" onClick={() => router.push("/workspace")}><IconArrowLeft size={16}/>{language === "zh" ? "返回工作台" : "Back to workspace"}</Button>
          </div>
        </div>

        {loading ? <div className="flex justify-center py-20"><IconLoader className="size-8 animate-spin text-slate-400"/></div> : history.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 px-6 py-16 text-center dark:border-white/10 dark:bg-white/[.03]">
            <IconHistory className="mx-auto mb-3 size-10 text-slate-300"/>
            <p className="text-base font-medium text-slate-600 dark:text-slate-300">{t("noHistory")}</p>
            <p className="mt-2 text-sm text-slate-400">{t("historyHint")}</p>
            <Button className="mt-5" onClick={() => router.push("/workspace")}>{language === "zh" ? "开始创作" : "Start creating"}</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {history.map((item) => <HistoryCard key={item.id} item={item} isShowingOriginal={showOriginalMap[item.id] ?? false} onToggleOriginal={() => setShowOriginalMap((previous) => ({ ...previous, [item.id]: !previous[item.id] }))} onDeleteHistory={deleteHistoryItem}/>)}
          </div>
        )}
        </main>
      </div>

      <Footer />
    </div>
  );
}
