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
    "mb-1 flex w-full items-center gap-3 rounded-xl px-2.5 py-3 text-sm font-normal transition",
    active
      ? "bg-sky-100 text-sky-800 dark:bg-sky-400/20 dark:text-sky-200"
      : "text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white"
  );

  return (
    <aside className="sticky top-[84px] hidden h-[calc(100vh-84px)] w-[224px] shrink-0 flex-col items-stretch justify-start border-r border-slate-200/70 px-3 py-5 dark:border-white/10 xl:flex">
      <p className="mb-2 px-3 text-[10px] font-bold tracking-[.18em] text-slate-400">{t("workspaceLabel")}</p>
      <Link href="/workspace" aria-current={currentPath === "/workspace" ? "page" : undefined} className={linkClass(currentPath === "/workspace")}>
        <IconSparkles size={19}/><span>{t("workspaceTitle")}</span>
      </Link>
      <p className="mb-2 mt-5 px-3 text-[10px] font-bold tracking-[.18em] text-slate-400">{t("aiTools")}</p>
      {cutoutEnabled && <Link href="/workspace/cutout" aria-current={currentPath === "/workspace/cutout" ? "page" : undefined} className={linkClass(currentPath === "/workspace/cutout")}>
        <IconCpu size={19}/><span>{t("smartCutout")}</span>
      </Link>}
      {videoEnabled && <Link href="/workspace?tool=video" className={linkClass(currentPath === "/workspace/video")}>
        <IconVideo size={19}/><span>{tr("图生视频","Image to video","画像から動画","이미지에서 동영상","Image en vidéo","Bild zu Video")}</span>
      </Link>}
      <Link href="/workspace/ecommerce" aria-current={currentPath === "/workspace/ecommerce" ? "page" : undefined} className={linkClass(currentPath === "/workspace/ecommerce")}>
        <IconPhoto size={19}/><span>{tr("电商创作","E-commerce","EC制作","이커머스","E-commerce","E-Commerce")}</span>
      </Link>
      <Link href="/workspace/history" aria-current={currentPath === "/workspace/history" ? "page" : undefined} className={linkClass(currentPath === "/workspace/history")}>
        <IconHistory size={19}/><span>{t("history")}</span>
      </Link>
    </aside>
  );
}
