"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { useLanguage } from "@/components/language-provider";
import { showErrorDialog } from "@/components/GlobalErrorDialog";
import SiteLogo from "@/components/SiteLogo";
import AvatarDropdown from "@/components/AvatarDropdown";
import MobileHeaderMenu from "@/components/MobileHeaderMenu";
import { AnimatedThemeToggler } from "@workspace/ui/components/animated-theme-toggler";
import CheckinRewardButton from "@/components/CheckinRewardButton";
import Footer from "@/components/Footer";
import { Button } from "@workspace/ui/components/button";
import { IconSparkles, IconScissors, IconVideo, IconHistory, IconUpload, IconLoader2, IconWand, IconDownload, IconClock, IconCoins, IconChevronRight } from "@tabler/icons-react";
import { cn } from "@workspace/ui/lib/utils";

type Task = { id: string; status: string; videoUrl: string | null; error?: string | null };

export default function ImageToVideoPage() {
  const router = useRouter();
  const { t, language } = useLanguage();
  const tr = (zh: string, en: string, ja: string, ko: string, fr: string, de: string) => ({ zh, en, ja, ko, fr, de })[language];
  const { data: session, isPending } = authClient.useSession();
  const [points, setPoints] = useState(0);
  const [pointsPerSecond, setPointsPerSecond] = useState(1);
  const [enabled, setEnabled] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [prompt, setPrompt] = useState("");
  const [resolution, setResolution] = useState<"480p" | "768p" | "1080p">("768p");
  const [duration, setDuration] = useState(5);
  const [aspectRatio, setAspectRatio] = useState<"portrait" | "landscape">("portrait");
  const [openSettingMenu, setOpenSettingMenu] = useState<"ratio" | "resolution" | "duration" | null>(null);
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [task, setTask] = useState<Task | null>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cancelPolling = useRef(false);

  useEffect(() => {
    if (!isPending && !session) router.replace("/signin");
  }, [isPending, session, router]);

  useEffect(() => {
    let active = true;
    fetch("/api/site-settings", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : { siteName: "Nobe" })
      .then((settings: { siteName?: string }) => {
        if (active) document.title = `图生视频 - ${settings.siteName?.trim() || "Nobe"}`;
      })
      .catch(() => {
        if (active) document.title = "图生视频 - Nobe";
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!session) return;
    let active = true;
    fetch("/api/account/points", { cache: "no-store" })
      .then((r) => r.ok ? r.json() : Promise.reject(new Error("积分信息读取失败。")))
      .then((data) => {
        if (!active) return;
        setPoints(Number(data.balance) || 0);
        setEnabled(data.videoApiEnabled === true);
        setPointsPerSecond(Math.max(0, Number(data.videoPointsPerSecond ?? 1)));
      })
      .catch((error) => console.error("Video settings load failed:", error));
    return () => { active = false; };
  }, [session]);

  useEffect(() => {
    if (!file) { setPreview(""); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (resolution === "1080p" && duration > 10) setDuration(10);
  }, [resolution, duration]);

  useEffect(() => {
    if (!busy) { setElapsed(0); return; }
    const started = Date.now();
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [busy]);

  const estimatedPoints = useMemo(() => duration * pointsPerSecond, [duration, pointsPerSecond]);

  async function pollTask(taskId: string) {
    const deadline = Date.now() + 2 * 60 * 60 * 1000;
    while (!cancelPolling.current && Date.now() < deadline) {
      await new Promise((resolve) => window.setTimeout(resolve, 8000));
      if (cancelPolling.current) return;
      try {
        const response = await fetch(`/api/video?taskId=${encodeURIComponent(taskId)}`, { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "查询视频任务失败。");
        const nextTask = result.task as Task;
        setTask(nextTask);
        if (nextTask.status === "succeeded" && nextTask.videoUrl) {
          setVideoUrl(nextTask.videoUrl);
          setBusy(false);
          await refreshPoints();
          return;
        }
        if (nextTask.status === "failed") {
          setBusy(false);
          await refreshPoints();
          showErrorDialog(nextTask.error || "视频生成失败，本次积分已退还。");
          return;
        }
      } catch (error) {
        console.error("Video task polling failed:", error);
      }
    }
    if (!cancelPolling.current) {
      setBusy(false);
      showErrorDialog("视频生成等待时间较长，任务仍可能在后台运行。请稍后重新进入本页面查询，避免重复提交。");
    }
  }

  async function refreshPoints() {
    try {
      const response = await fetch("/api/account/points", { cache: "no-store" });
      if (response.ok) {
        const data = await response.json();
        setPoints(Number(data.balance) || 0);
      }
    } catch { /* keep the current balance until the next refresh */ }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) { showErrorDialog("请先上传一张图片。"); return; }
    if (!prompt.trim()) { showErrorDialog("请填写视频描述词。"); return; }
    cancelPolling.current = false;
    setBusy(true);
    setTask(null);
    setVideoUrl("");
    try {
      const form = new FormData();
      form.append("image", file);
      form.append("prompt", prompt.trim());
      form.append("resolution", resolution);
      form.append("duration", String(duration));
      form.append("aspectRatio", aspectRatio);
      const response = await fetch("/api/video", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "视频任务提交失败。");
      const newTask = result.task as Task;
      setTask(newTask);
      await refreshPoints();
      if (newTask.status === "succeeded" && newTask.videoUrl) {
        setVideoUrl(newTask.videoUrl);
        setBusy(false);
      } else if (newTask.status === "failed") {
        setBusy(false);
        showErrorDialog(newTask.error || "视频生成失败，积分已退还。");
      } else {
        void pollTask(newTask.id);
      }
    } catch (error) {
      setBusy(false);
      await refreshPoints();
      showErrorDialog(error instanceof Error ? error.message : "视频生成失败，请稍后重试。");
    }
  }

  useEffect(() => () => { cancelPolling.current = true; }, []);

  if (!session) return null;

  const navClass = "flex min-w-0 items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-[10px] font-semibold transition xl:w-full xl:justify-start xl:gap-3 xl:px-3 xl:text-sm";
  const activeClass = "bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300";
  const idleClass = "text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white";

  return (
    <>
      <header className="sticky top-0 z-[100] w-full border-b border-sky-100/80 bg-white/95 px-4 py-2.5 shadow-sm backdrop-blur-2xl dark:border-white/10 dark:bg-[#081827]/95 sm:px-6">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2"><SiteLogo /></Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-3 xl:flex">
              <AnimatedThemeToggler className="hover:cursor-pointer" />
              <CheckinRewardButton authenticated />
              <span className="whitespace-nowrap rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-sm font-semibold tabular-nums">{t("points")}: {points}</span>
              <Link href="/recharge" className="whitespace-nowrap rounded-full bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground">{t("recharge")}</Link>
            </div>
            <AvatarDropdown session={session} />
            <CheckinRewardButton variant="mobile" authenticated />
            <MobileHeaderMenu authMode="authenticated" surface="app" pointsBalance={points} />
          </div>
        </div>
      </header>

      <main className="flex min-h-[calc(100vh-68px)] w-full min-w-0 overflow-hidden bg-[#f4f7fb] text-slate-900 dark:bg-[#071321] dark:text-slate-100">
        <aside className="fixed inset-x-0 bottom-0 z-[110] flex h-[68px] w-full items-center justify-around border-t border-slate-200/80 bg-white/95 px-1 py-1 shadow-[0_-12px_36px_-30px_rgba(15,70,120,.28)] backdrop-blur-xl dark:border-white/10 dark:bg-[#0b1b2b]/95 xl:sticky xl:top-[68px] xl:h-[calc(100vh-68px)] xl:w-[224px] xl:flex-col xl:items-stretch xl:justify-start xl:border-r xl:border-t-0 xl:px-3 xl:py-5">
          <p className="mb-2 hidden px-3 text-[10px] font-bold tracking-[.18em] text-slate-400 xl:block">{t("workspaceLabel")}</p>
          <Link href="/workspace" className={cn(navClass, idleClass)}><IconSparkles size={19}/><span>{t("workspaceTitle")}</span></Link>
          <p className="mb-2 mt-5 hidden px-3 text-[10px] font-bold tracking-[.18em] text-slate-400 xl:block">{t("aiTools")}</p>
          <Link href="/workspace/cutout" className={cn(navClass, idleClass)}><IconScissors size={19}/><span>{tr("智能抠图","Smart cutout","スマート切り抜き","스마트 배경 제거","Détourage intelligent","Intelligente Freistellung")}</span></Link>
          <Link href="/workspace/video" aria-current="page" className={cn(navClass, activeClass)}><IconVideo size={19}/><span>{tr("图生视频","Image to video","画像から動画","이미지에서 동영상","Image en vidéo","Bild zu Video")}</span></Link>
          <Link href="/workspace?view=cutout#workspace-history" className={cn(navClass, idleClass + " xl:mt-auto")}><IconHistory size={19}/><span>{t("history")}</span></Link>
        </aside>

        <div className="min-w-0 flex-1 overflow-x-hidden pb-24 xl:pb-0">
          <div className="mx-auto min-h-[calc(100vh-68px)] w-full max-w-[1440px] px-4 py-6 sm:px-7 sm:py-9 xl:px-10">
            <div className="mb-7 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5 dark:border-white/10">
              <div>
                <p className="flex items-center gap-2 text-[10px] font-bold tracking-[.2em] text-sky-600 dark:text-sky-300"><IconVideo size={14}/>{tr("AI 视频创作","AI VIDEO CREATION","AI動画制作","AI 동영상 제작","CRÉATION VIDÉO IA","KI-VIDEOKREATION")}</p>
                <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{tr("图生视频","Image to video","画像から動画","이미지에서 동영상","Image en vidéo","Bild zu Video")}</h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">{tr("上传一张图片，描述你希望发生的画面变化，生成一段动态视频。","Upload an image, describe the motion you want, and create a video.","画像をアップロードし、動きの内容を説明して動画を生成します。","이미지를 업로드하고 원하는 움직임을 설명해 동영상을 생성하세요.","Importez une image, décrivez le mouvement souhaité et créez une vidéo.","Laden Sie ein Bild hoch, beschreiben Sie die gewünschte Bewegung und erstellen Sie ein Video.")}</p>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-3 py-2 text-sm"><IconCoins size={17} className="text-primary"/><span className="text-muted-foreground">{t("points")}</span><strong className="tabular-nums">{points}</strong></div>
            </div>

            {!enabled ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-white/10 dark:bg-[#102235]">{tr("图生视频功能暂未开放，请稍后再试。","Image-to-video is not currently available. Please try again later.","画像から動画への機能は現在利用できません。後でもう一度お試しください。","이미지 동영상 기능은 현재 사용할 수 없습니다. 나중에 다시 시도하세요.","La fonction image en vidéo n’est pas disponible actuellement. Réessayez plus tard.","Die Bild-zu-Video-Funktion ist derzeit nicht verfügbar. Bitte versuchen Sie es später erneut.")}</div>
            ) : (
              <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_390px]">
                <section className="space-y-4">
                  <div className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#0d2032] sm:p-6">
                    <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">{tr("参考图片","Reference image","参照画像","참조 이미지","Image de référence","Referenzbild")}</h2><span className="text-xs text-slate-400">JPG / PNG / WEBP</span></div>
                    <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => setFile(event.target.files?.[0] || null)}/>
                    {preview ? (
                      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-black/20">
                        <img src={preview} alt="Reference preview" className="mx-auto max-h-[420px] max-w-full object-contain"/>
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white/90 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#102235]/90"><span className="min-w-0 truncate text-slate-500">{file?.name}</span><button type="button" onClick={() => { setFile(null); if (fileInputRef.current) fileInputRef.current.value = ""; }} className="rounded-lg px-3 py-1.5 font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-400/10">{tr("移除图片","Remove image","画像を削除","이미지 제거","Supprimer l’image","Bild entfernen")}</button></div>
                      </div>
                    ) : (
                      <button type="button" onClick={() => fileInputRef.current?.click()} className="flex min-h-[280px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-sky-300 bg-sky-50/50 px-5 py-8 text-center transition hover:border-sky-500 hover:bg-sky-50 dark:border-sky-400/20 dark:bg-sky-400/[.03] dark:hover:bg-sky-400/[.07]">
                        <span className="grid size-14 place-items-center rounded-2xl bg-sky-100 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300"><IconUpload size={26}/></span>
                        <strong className="mt-4 text-sm">{tr("点击上传参考图片","Click to upload a reference image","クリックして参照画像をアップロード","클릭하여 참조 이미지 업로드","Cliquez pour importer une image de référence","Klicken Sie, um ein Referenzbild hochzuladen")}</strong>
                        <span className="mt-2 text-xs text-slate-400">{tr("单张图片，最大 20MB","One image, up to 20MB","画像1枚、最大20MB","이미지 1장, 최대 20MB","Une image, 20 Mo maximum","Ein Bild, maximal 20 MB")}</span>
                      </button>
                    )}
                  </div>
                  <div className="rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#0d2032] sm:p-6">
                    <label htmlFor="video-prompt" className="flex items-center gap-2 text-sm font-semibold"><IconWand size={17} className="text-primary"/>{tr("视频描述词","Video prompt","動画プロンプト","동영상 프롬프트","Prompt vidéo","Video-Prompt")}</label>
                    <textarea id="video-prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={6} maxLength={4000} placeholder={tr("详细描述主体动作、镜头运动、环境变化、光线和风格。例如：镜头缓慢推进，人物自然转头微笑，背景树叶随微风轻轻摆动，电影级光影，画面稳定流畅。","Describe the subject's movement, camera motion, environment, lighting, and style in detail.","被写体の動き、カメラワーク、環境、照明、スタイルを詳しく説明してください。","피사체 움직임, 카메라 움직임, 환경, 조명 및 스타일을 자세히 설명하세요.","Décrivez en détail le mouvement du sujet, la caméra, l’environnement, l’éclairage et le style.","Beschreiben Sie Bewegung, Kameraführung, Umgebung, Licht und Stil möglichst genau.")} className="mt-3 w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm leading-6 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-400/10 dark:border-white/10 dark:bg-[#102235]" />
                    <p className="mt-2 text-right text-[11px] text-slate-400">{prompt.length}/4000</p>
                  </div>
                </section>

                <aside className="space-y-4 xl:sticky xl:top-24">
                  <form onSubmit={submit} className="space-y-5 rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0d2032]">
                    <div><h2 className="font-semibold">{tr("生成设置","Generation settings","生成設定","생성 설정","Paramètres de génération","Generierungseinstellungen")}</h2><p className="mt-1 text-xs text-slate-400">{tr("可根据需要调整视频规格。","Adjust the video specifications as needed.","必要に応じて動画仕様を調整します。","필요에 따라 동영상 사양을 조정하세요.","Ajustez les spécifications vidéo selon vos besoins.","Passen Sie die Videospezifikationen nach Bedarf an.")}</p></div>
                    <div className="space-y-4">
                      <div className="space-y-2"><label className="text-xs font-semibold text-slate-500">{tr("视频比例","Aspect ratio","アスペクト比","화면 비율","Format","Seitenverhältnis")}</label><div className="relative"><button type="button" aria-haspopup="listbox" aria-expanded={openSettingMenu === "ratio"} onClick={() => setOpenSettingMenu(current => current === "ratio" ? null : "ratio")} className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-sm dark:border-white/10 dark:bg-[#102235]"><span>{aspectRatio === "portrait" ? tr("竖屏 9:16","Portrait 9:16","縦 9:16","세로 9:16","Portrait 9:16","Hochformat 9:16") : tr("横屏 16:9","Landscape 16:9","横 16:9","가로 16:9","Paysage 16:9","Querformat 16:9")}</span><IconChevronRight className={cn("size-4 rotate-90 transition",openSettingMenu === "ratio" && "-rotate-90")}/></button>{openSettingMenu === "ratio" && <><button type="button" aria-label="关闭视频比例选项" className="fixed inset-0 z-30 cursor-default" onClick={() => setOpenSettingMenu(null)}/><div role="listbox" className="absolute left-0 right-0 top-full z-40 mt-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-[#102235]">{([{value:"portrait",label:tr("竖屏 9:16","Portrait 9:16","縦 9:16","세로 9:16","Portrait 9:16","Hochformat 9:16")},{value:"landscape",label:tr("横屏 16:9","Landscape 16:9","横 16:9","가로 16:9","Paysage 16:9","Querformat 16:9")}] as const).map(option=><button key={option.value} type="button" role="option" aria-selected={aspectRatio===option.value} onClick={()=>{setAspectRatio(option.value);setOpenSettingMenu(null);}} className={cn("flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm hover:bg-slate-50 dark:hover:bg-white/5",aspectRatio===option.value&&"bg-violet-50 font-semibold text-violet-700 dark:bg-violet-400/10 dark:text-violet-300")}>{option.label}</button>)}</div></>}</div></div>
                      <div className="space-y-2"><label className="text-xs font-semibold text-slate-500">{tr("输出分辨率","Resolution","解像度","해상도","Résolution","Auflösung")}</label><div className="relative"><button type="button" aria-haspopup="listbox" aria-expanded={openSettingMenu === "resolution"} onClick={() => setOpenSettingMenu(current => current === "resolution" ? null : "resolution")} className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-sm dark:border-white/10 dark:bg-[#102235]"><span>{resolution}</span><IconChevronRight className={cn("size-4 rotate-90 transition",openSettingMenu === "resolution" && "-rotate-90")}/></button>{openSettingMenu === "resolution" && <><button type="button" aria-label="关闭分辨率选项" className="fixed inset-0 z-30 cursor-default" onClick={() => setOpenSettingMenu(null)}/><div role="listbox" className="absolute left-0 right-0 top-full z-40 mt-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-[#102235]">{(["480p","768p","1080p"] as const).map(option=><button key={option} type="button" role="option" aria-selected={resolution===option} onClick={()=>{setResolution(option);setOpenSettingMenu(null);}} className={cn("flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm hover:bg-slate-50 dark:hover:bg-white/5",resolution===option&&"bg-violet-50 font-semibold text-violet-700 dark:bg-violet-400/10 dark:text-violet-300")}>{option}</button>)}</div></>}</div></div>
                      <div className="space-y-2"><label className="text-xs font-semibold text-slate-500">{tr("视频时长","Duration","動画の長さ","동영상 길이","Durée","Dauer")}</label><div className="relative"><button type="button" aria-haspopup="listbox" aria-expanded={openSettingMenu === "duration"} onClick={() => setOpenSettingMenu(current => current === "duration" ? null : "duration")} className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-sm dark:border-white/10 dark:bg-[#102235]"><span>{duration} {tr("秒","seconds","秒","초","secondes","Sekunden")}</span><IconChevronRight className={cn("size-4 rotate-90 transition",openSettingMenu === "duration" && "-rotate-90")}/></button>{openSettingMenu === "duration" && <><button type="button" aria-label="关闭时长选项" className="fixed inset-0 z-30 cursor-default" onClick={() => setOpenSettingMenu(null)}/><div role="listbox" className="absolute left-0 right-0 top-full z-40 mt-2 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-[#102235]">{Array.from({length:resolution==="1080p"?10:15},(_,i)=>i+1).map(seconds=><button key={seconds} type="button" role="option" aria-selected={duration===seconds} onClick={()=>{setDuration(seconds);setOpenSettingMenu(null);}} className={cn("flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm hover:bg-slate-50 dark:hover:bg-white/5",duration===seconds&&"bg-violet-50 font-semibold text-violet-700 dark:bg-violet-400/10 dark:text-violet-300")}>{seconds} {tr("秒","seconds","秒","초","secondes","Sekunden")}</button>)}</div></>}</div></div>
                    </div>
                    <div className="rounded-xl bg-sky-50 p-4 dark:bg-sky-400/5"><div className="flex items-center justify-between text-sm"><span className="text-sky-700 dark:text-sky-300">{tr("预计消耗积分","Estimated points","予想消費ポイント","예상 포인트","Points estimés","Geschätzte Punkte")}</span><strong className="text-xl tabular-nums text-sky-800 dark:text-sky-200">{estimatedPoints}</strong></div><p className="mt-1 text-[11px] text-sky-700/70 dark:text-sky-300/70">{pointsPerSecond} {tr("积分 / 秒","points / second","ポイント / 秒","포인트 / 초","points / seconde","Punkte / Sekunde")}</p></div>
                    <Button type="submit" disabled={busy || !file || !prompt.trim() || points < estimatedPoints} className="h-12 w-full bg-sky-600 font-semibold text-white hover:bg-sky-700 disabled:opacity-50">{busy ? <><IconLoader2 size={18} className="mr-2 animate-spin"/>{tr("正在生成视频…","Generating video…","動画を生成中…","동영상 생성 중…","Génération vidéo…","Video wird erstellt…")}</> : <><IconVideo size={18} className="mr-2"/>{tr("生成视频","Generate video","動画を生成","동영상 생성","Générer la vidéo","Video generieren")}</>}</Button>
                    {points < estimatedPoints && <p className="text-center text-xs text-rose-500">{tr("积分不足，请先充值。","Insufficient points. Please top up first.","ポイントが不足しています。先にチャージしてください。","포인트가 부족합니다. 먼저 충전하세요.","Points insuffisants. Rechargez d’abord.","Nicht genügend Punkte. Bitte laden Sie zuerst auf.")} <Link href="/recharge" className="font-semibold underline">{t("recharge")}</Link></p>}
                    <p className="text-center text-[11px] leading-5 text-slate-400">{tr("视频生成通常需要数分钟，请勿重复提交。","Video generation usually takes several minutes. Please do not submit duplicate requests.","動画生成には数分かかります。重複して送信しないでください。","동영상 생성에는 몇 분이 걸립니다. 중복 제출하지 마세요.","La génération vidéo prend généralement plusieurs minutes. Évitez les demandes en double.","Die Videogenerierung dauert normalerweise einige Minuten. Bitte senden Sie keine doppelten Anfragen.")}</p>
                  </form>

                  {(busy || task || videoUrl) && <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0d2032]">
                    <div className="flex items-center justify-between gap-2"><h3 className="font-semibold">{tr("生成进度","Generation progress","生成状況","생성 진행","Progression","Fortschritt")}</h3>{busy && <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 dark:bg-sky-400/10 dark:text-sky-300">{tr("处理中","Processing","処理中","처리 중","En cours","In Bearbeitung")}</span>}</div>
                    {busy && <div className="mt-4"><div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10"><div className="h-full w-1/3 animate-pulse rounded-full bg-sky-500"/></div><p className="mt-3 flex items-center gap-2 text-xs text-slate-400"><IconClock size={14}/>{Math.floor(elapsed / 60).toString().padStart(2, "0")}:{(elapsed % 60).toString().padStart(2, "0")} · {tr("正在等待视频结果","Waiting for the video result","動画の結果を待っています","동영상 결과 대기 중","En attente du résultat vidéo","Warten auf das Videoergebnis")}</p></div>}
                    {videoUrl && <div className="mt-4 space-y-3"><video controls playsInline preload="metadata" src={videoUrl} className="w-full rounded-xl bg-black"/><a href={videoUrl + "?download=1"} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-700 dark:bg-sky-600 dark:hover:bg-sky-500"><IconDownload size={17}/>{tr("下载视频","Download video","動画をダウンロード","동영상 다운로드","Télécharger la vidéo","Video herunterladen")}</a></div>}
                  </div>}
                </aside>
              </div>
            )}
          </div>
        </div>
      </main>
      <div className="pb-20 xl:pb-0"><Footer showFriendLinks={false} alwaysShow showOnMobile /></div>
    </>
  );
}
