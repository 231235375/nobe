"use client";

import Link from "next/link";
import { useLanguage } from "@/components/language-provider";
import { IconSparkles, IconCpu, IconVideo, IconPhoto, IconHistory } from "@tabler/icons-react";
import { cn } from "@workspace/ui/lib/utils";

type Props = {
  currentPath: string;
  videoEnabled: boolean;
  cutoutEnabled: boolean;
};

export default function WorkspaceSidebar({ currentPath, videoEnabled, cutoutEnabled }: Props) {
  const { t, language } = useLanguage();
  const tr = (zh: string, en: string, ja: string, ko: string, fr: string, de: string) =>
    ({ zh, en, ja, ko, fr, de })[language];
  const linkClass = (active: boolean) => cn(
    "mb-1 flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-3 text-sm font-medium transition-all duration-200",
    active
      ? "border-violet-200/80 bg-violet-100 text-violet-900 shadow-sm dark:border-violet-300/15 dark:bg-violet-400/20 dark:text-violet-100"
      : "text-slate-500 hover:border-slate-200/80 hover:bg-white hover:text-slate-900 hover:shadow-sm dark:text-slate-400 dark:hover:border-white/10 dark:hover:bg-white/5 dark:hover:text-white"
  );

  return (
    <aside className="sticky top-20 mt-0 hidden h-fit w-[224px] shrink-0 flex-col items-stretch justify-start rounded-2xl border border-slate-200/80 bg-white/95 px-3 py-4 shadow-sm shadow-slate-200/50 backdrop-blur-sm dark:border-white/10 dark:bg-[#0d1b2a]/95 dark:shadow-black/10 xl:flex xl:self-start">
      <Link scroll={false} href="/workspace" aria-current={currentPath === "/workspace" ? "page" : undefined} className={linkClass(currentPath === "/workspace")}>
        <IconSparkles size={19}/><span>{t("workspaceTitle")}</span>
      </Link>
      <p className="mb-2 mt-5 px-3 text-[10px] font-bold tracking-[.18em] text-slate-400">{t("aiTools")}</p>
      {cutoutEnabled && <Link scroll={false} href="/workspace/cutout" aria-current={currentPath === "/workspace/cutout" ? "page" : undefined} className={linkClass(currentPath === "/workspace/cutout")}>
        <IconCpu size={19}/><span>{t("smartCutout")}</span>
      </Link>}
      {videoEnabled && <Link scroll={false} href="/workspace/video" className={linkClass(currentPath === "/workspace/video")}>
        <IconVideo size={19}/><span>{tr("图生视频","Image to video","画像から動画","이미지에서 동영상","Image en vidéo","Bild zu Video")}</span>
      </Link>}
      <Link scroll={false} href="/workspace/ecommerce" aria-current={currentPath === "/workspace/ecommerce" ? "page" : undefined} className={linkClass(currentPath === "/workspace/ecommerce")}>
        <IconPhoto size={19}/><span>{tr("电商创作","E-commerce","EC制作","이커머스","E-commerce","E-Commerce")}</span>
      </Link>
      <Link scroll={false} href="/workspace/history" aria-current={currentPath === "/workspace/history" ? "page" : undefined} className={linkClass(currentPath === "/workspace/history")}>
        <IconHistory size={19}/><span>{t("history")}</span>
      </Link>
    </aside>
  );
}
