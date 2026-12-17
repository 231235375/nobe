"use client";

import axios from "axios";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { IconSparkles, IconCpu, IconVideo, IconHistory, IconShoppingBag } from "@tabler/icons-react";
import { useLanguage } from "@/components/language-provider";
import { cn } from "@workspace/ui/lib/utils";

export default function WorkspaceBottomNav() {
  const pathname = usePathname();
  const { t, language } = useLanguage();
  const [videoApiEnabled, setVideoApiEnabled] = useState<boolean | null>(null);
  const [videoSelected, setVideoSelected] = useState(false);

  useEffect(() => {
    const syncVideoSelection = () => setVideoSelected(pathname === "/workspace" && new URLSearchParams(window.location.search).get("tool") === "video");
    syncVideoSelection();
    window.addEventListener("popstate", syncVideoSelection);
    return () => window.removeEventListener("popstate", syncVideoSelection);
  }, [pathname]);

  useEffect(() => {
    let active = true;
    axios.get(`/api/account/points?lang=${language}`)
      .then((response) => {
        if (active) setVideoApiEnabled(response.data.videoApiEnabled === true);
      })
      .catch(() => {
        if (active) setVideoApiEnabled(false);
      });
    return () => { active = false; };
  }, [language]);

  const isHome = pathname === "/workspace" && !videoSelected;
  const isCutout = pathname === "/workspace/cutout";
  const isVideo = pathname === "/workspace/video" || videoSelected;
  const isHistory = pathname === "/workspace/history";
  const isEcommerce = pathname === "/workspace/ecommerce";
  const itemClass = "flex min-w-[64px] max-w-[88px] shrink-0 flex-[0_0_20%] flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[10px] font-semibold transition";
  const activeClass = "bg-sky-100 text-sky-800 dark:bg-sky-400/20 dark:text-sky-200";
  const inactiveClass = "text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white";

  return (
    <nav aria-label={language === "zh" ? "工作台菜单" : "Workspace menu"} className="fixed inset-x-2 bottom-2 z-[110] flex h-[60px] flex-nowrap items-center justify-start gap-1 overflow-x-auto overscroll-x-contain touch-pan-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden rounded-2xl border border-slate-200/80 bg-white/95 px-2 py-1 shadow-[0_-12px_36px_-30px_rgba(15,70,120,.28)] backdrop-blur-xl dark:border-white/10 dark:bg-[#0b1b2b]/95 xl:hidden">
      <Link href="/workspace" onClick={() => setVideoSelected(false)} aria-current={isHome ? "page" : undefined} className={cn(itemClass, isHome ? activeClass : inactiveClass)}>
        <IconSparkles size={19}/><span className="leading-none">{t("workspaceTitle")}</span>
      </Link>
      <Link href="/workspace/cutout" onClick={() => setVideoSelected(false)} aria-current={isCutout ? "page" : undefined} className={cn(itemClass, isCutout ? activeClass : inactiveClass)}>
        <IconCpu size={19}/><span className="leading-none">{language === "zh" ? "智能抠图" : "Smart cutout"}</span>
      </Link>
      {videoApiEnabled !== false && (
        <Link href="/workspace?tool=video" onClick={() => setVideoSelected(true)} aria-current={isVideo ? "page" : undefined} className={cn(itemClass, isVideo ? activeClass : inactiveClass)}>
          <IconVideo size={19}/><span className="leading-none">{language === "zh" ? "图生视频" : "Image to video"}</span>
        </Link>
      )}
      <Link href="/workspace/ecommerce" onClick={() => setVideoSelected(false)} aria-current={isEcommerce ? "page" : undefined} className={cn(itemClass, isEcommerce ? activeClass : inactiveClass)}>
        <IconShoppingBag size={19}/><span className="leading-none">{language === "zh" ? "电商创作" : "E-commerce"}</span>
      </Link>
      <Link href="/workspace/history" onClick={() => setVideoSelected(false)} aria-current={isHistory ? "page" : undefined} className={cn(itemClass, isHistory ? activeClass : inactiveClass)}>
        <IconHistory size={19}/><span className="leading-none">{t("history")}</span>
      </Link>
    </nav>
  );
}
