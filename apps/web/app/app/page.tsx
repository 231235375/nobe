"use client";

import axios from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { AnimatedThemeToggler } from "@workspace/ui/components/animated-theme-toggler";
import AvatarDropdown from "@/components/AvatarDropdown";
import { Button } from "@workspace/ui/components/button";
import HistoryCard from "@/app/app/_components/HistoryCard";
import FileSelector from "@/app/app/_components/FileSelector";
import ProcessedImageCard from "@/app/app/_components/ProcessedImageCard";
import LanguageToggle from "@/components/LanguageToggle";
import MobileHeaderMenu from "@/components/MobileHeaderMenu";
import DynamicNavigation from "@/components/DynamicNavigation";
import SiteLogo from "@/components/SiteLogo";
import Footer from "@/components/Footer";
import { useLanguage } from "@/components/language-provider";
import {
  IconCloudUpload,
  IconDots,
  IconLoader,
  IconAlertOctagon,
  IconHistory,
  IconTrash,
  IconPlus,
  IconSparkles,
  IconCpu,
  IconShieldCheck,
} from "@tabler/icons-react";
import { cn } from "@workspace/ui/lib/utils";

export type State = "idle" | "processing" | "done" | "error";

export type UploadServerData = {
  jobId: string;
  sourceUrl: string;
};

export type HistoryItem = {
  id: string;
  originalName: string;
  sourceUrl: string;
  resultUrl: string;
  createdAt: string;
  expiresAt: string;
};

export default function App() {
  const router = useRouter();
  const { t } = useLanguage();
  const [state, setState] = useState<State>("idle");
  const [processingState, setProcessingState] = useState<
    "uploading" | "queued" | "removing-bg" | null
  >(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentUploadIndex, setCurrentUploadIndex] = useState(1);
  const [totalUploadCount, setTotalUploadCount] = useState(1);
  const [isUploading, setIsUploading] = useState(false);
  const filesListRef = useRef<File[]>([]);

  const [processedImages, setProcessedImages] = useState<
    { src: string; originalSrc?: string; originalName: string; expiresAt: string }[]
  >([]);

  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [processingError, setProcessingError] = useState("");
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isDeletingAll, setIsDeletingAll] = useState(false);
  const [pointsBalance, setPointsBalance] = useState(0);
  const [briaPointsCost, setBriaPointsCost] = useState(1);
  const [nanoPointsCost, setNanoPointsCost] = useState(1);
  const [briaDisplayName, setBriaDisplayName] = useState("Bria RMBG 3.0");
  const [briaDescription, setBriaDescription] = useState("快速一键智能抠图，精准识别主体并保留边缘细节。");
  const [nanoDisplayName, setNanoDisplayName] = useState("Nano Banana 3");
  const [nanoDescription, setNanoDescription] = useState("AI 精细抠图，支持自定义描述词与蒙版控制。");
  const [workspaceUploadHint, setWorkspaceUploadHint] = useState("点击下方区域或拖放图片，开始处理。");
  const [workspaceIntroText, setWorkspaceIntroText] = useState("专注于精准抠图、保留细节与高品质图像处理的创作空间。");
  const [isAdmin, setIsAdmin] = useState(false);
  const [showOriginalMap, setShowOriginalMap] = useState<Record<string, boolean>>({});
  const [selectedEngine, setSelectedEngine] = useState<"bria" | "nano">("bria");
  const [nanoPrompt, setNanoPrompt] = useState("Precisely remove the background. Preserve the subject, fine edges, and all original details.");
  const [preserveDetails, setPreserveDetails] = useState(["hair", "transparent", "texture", "text", "holes"]);
  const [maskTool, setMaskTool] = useState<"brush" | "eraser">("brush");
  const [brushSize, setBrushSize] = useState(32);

  const { data: session, isPending } = authClient.useSession();

  const fetchPoints = async () => {
    try {
      const res = await axios.get("/api/account/points");
      const balance = Number(res.data.balance) || 0;
      setPointsBalance(balance);
      setBriaPointsCost(Math.max(0, Number(res.data.briaPointsCost ?? res.data.pointsPerImage ?? 1)));
      setNanoPointsCost(Math.max(0, Number(res.data.nanoPointsCost ?? 1)));
      setBriaDisplayName(typeof res.data.briaDisplayName === "string" ? res.data.briaDisplayName : "Bria RMBG 3.0");
      setBriaDescription(typeof res.data.briaDescription === "string" ? res.data.briaDescription : "快速一键智能抠图，精准识别主体并保留边缘细节。");
      setNanoDisplayName(typeof res.data.nanoDisplayName === "string" ? res.data.nanoDisplayName : "Nano Banana 3");
      setNanoDescription(typeof res.data.nanoDescription === "string" ? res.data.nanoDescription : "AI 精细抠图，支持自定义描述词与蒙版控制。");
      setWorkspaceUploadHint(typeof res.data.workspaceUploadHint === "string" ? res.data.workspaceUploadHint : "点击下方区域或拖放图片，开始处理。");
      setWorkspaceIntroText(typeof res.data.workspaceIntroText === "string" ? res.data.workspaceIntroText : "专注于精准抠图、保留细节与高品质图像处理的创作空间。");
    } catch (error) {
      console.error("Failed to fetch points balance:", error);
    }
  };

  const fetchHistory = async () => {
    setIsLoadingHistory(true);
    try {
      const res = await axios.get("/api/history");
      setHistory(res.data.images || []);
    } catch (error) {
      console.error("Failed to fetch history:", error);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const handleDeleteHistory = async (id: string) => {
    try {
      const itemToDelete = history.find((item) => item.id === id);
      await axios.delete(`/api/history?id=${id}`);
      setHistory((prev) => prev.filter((item) => item.id !== id));

      if (itemToDelete) {
        setProcessedImages((prev) => {
          const updated = prev.filter(
            (img) => img.src !== itemToDelete.resultUrl
          );
          if (updated.length === 0 && state === "done") {
            setState("idle");
          }
          return updated;
        });
      }
    } catch (error) {
      console.error("Failed to delete history item:", error);
    }
  };

  const handleDeleteAllHistory = async () => {
    setIsDeletingAll(true);
    try {
      await axios.delete("/api/history?all=true");
      setHistory([]);
      setProcessedImages([]);
      if (state === "done") {
        setState("idle");
      }
    } catch (error) {
      console.error("Failed to delete all history:", error);
    } finally {
      setIsDeletingAll(false);
    }
  };

  const uploadFiles = async (files: File[]) => {
    setIsUploading(true);
    setProcessingError("");
    setUploadProgress(0);
    setTotalUploadCount(files.length);
    setCurrentUploadIndex(1);
    const completed: { src: string; originalSrc?: string; originalName: string; expiresAt: string }[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!file) continue;
        setCurrentUploadIndex(i + 1);
        setUploadProgress(0);
        setProcessingState("uploading");

        const form = new FormData();
        form.append("file", file);
        form.append("taskId", crypto.randomUUID());
        const response = await axios.post("/api/process", form, {
          timeout: 180000,
          onUploadProgress: (event) => {
            if (event.total) {
              setUploadProgress(Math.round((event.loaded / event.total) * 100));
              if (event.loaded >= event.total) setProcessingState("removing-bg");
            }
          },
        });

        const image = response.data.image;
        if (!image?.resultUrl) throw new Error("The processing service returned no image.");
        completed.push({ src: image.resultUrl, originalSrc: image.sourceUrl, originalName: image.originalName || file.name, expiresAt: image.expiresAt || new Date(new Date(image.createdAt).getTime() + 7 * 24 * 60 * 60 * 1000).toISOString() });
        setProcessedImages([...completed]);
      }

      setProcessedImages(completed);
      await fetchPoints();
      setProcessingState(null);
      setState("done");
    } catch (error) {
      console.error("Image processing failed:", error);
      await fetchPoints();
      const message = axios.isAxiosError(error) ? error.response?.data?.error : null;
      setProcessingError(typeof message === "string" ? message : t("errorTitle"));
      setState("error");
    } finally {
      setIsUploading(false);
    }
  };

  useEffect(() => {
    if (!isPending && !session) {
      router.push("/signin");
    }
  }, [isPending, session, router]);

  useEffect(() => {
    if (session) {
      fetchHistory();
      fetchPoints();
    }
  }, [session]);

  useEffect(() => {
    if (!session) {
      setIsAdmin(false);
      return;
    }
    fetch("/api/admin/check", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : { isAdmin: false })
      .then((result: { isAdmin?: boolean }) => setIsAdmin(result.isAdmin === true))
      .catch(() => setIsAdmin(false));
  }, [session]);

  useEffect(() => {
    if (state === "done") {
      fetchHistory();
    }
  }, [state]);

  useEffect(() => {
    if (isUploading) {
      setProcessingState("uploading");
    }
  }, [isUploading]);

  useEffect(() => {
    if (state === "processing" && !isUploading && processingState === null) {
      const processFiles = async () => {
        try {
          await uploadFiles(filesListRef.current);
        } catch (error) {
          console.error(error);
          setState("error");
        }
      };

      processFiles();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, isUploading, processingState]);

  if (!session) {
    return null;
  }

  return (
    <>
      <header className="sticky top-0 z-[100] w-full max-w-full px-4 sm:px-6 xl:px-8 py-2 md:py-4 border-b bg-background/80 backdrop-blur-md md:[&_*]:font-sans" style={{ zIndex: 100 }}>
        <div className="flex justify-center items-center w-full">
          <div className="flex min-w-0 justify-between items-center gap-3 w-full max-w-6xl">
            <Link
              href="/"
              className="flex justify-between items-center gap-2 hover:opacity-90"
            >
              <SiteLogo />
            </Link>

            <div className="flex items-center gap-2 sm:gap-3">
              <div className="hidden xl:flex min-w-0 items-center gap-3 2xl:gap-5">
                <DynamicNavigation surface="app" />
                <LanguageToggle />
                <AnimatedThemeToggler className="hover:cursor-pointer" />
                <span className="inline-flex items-center rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-sm font-semibold tabular-nums text-primary whitespace-nowrap">{t("points")}: {pointsBalance}</span>
                {isAdmin && (
                  <Link href="/admin" className="inline-flex items-center rounded-lg border border-[#292929] bg-[#111111] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:border-[#444444] hover:bg-[#242424] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#777777] focus-visible:ring-offset-2">
                    {t("adminTitle")}
                  </Link>
                )}
              </div>
              <AvatarDropdown session={session} />
              <MobileHeaderMenu authMode="authenticated" surface="app" isAdmin={isAdmin} pointsBalance={pointsBalance} />
            </div>
          </div>
        </div>
      </header>

      <main className="relative isolate flex min-w-0 max-w-full flex-col items-center min-h-[calc(100vh-70px)] w-full overflow-hidden bg-[radial-gradient(ellipse_at_50%_0%,hsl(var(--primary)/0.09),transparent_55%)] px-4 sm:px-6 md:px-10 py-8 md:py-12">
        <section className="flex min-w-0 max-w-full flex-col items-center w-full max-w-6xl min-h-100">
          {state === "idle" && (
            <div className="flex flex-col items-stretch gap-7 w-full max-w-5xl md:[&_*]:font-sans">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-primary"><IconSparkles size={14} /> NOBE 创意工作室</div>
                  <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{workspaceUploadHint}</h1>
                  <p className="max-w-xl text-sm leading-6 text-muted-foreground">{workspaceIntroText}</p>
                </div>
                
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 w-full">
                <button
                  type="button"
                  onClick={() => setSelectedEngine("bria")}
                  aria-pressed={selectedEngine === "bria"}
                  className={cn(
                    "group relative overflow-hidden rounded-2xl border p-5 sm:p-6 text-left transition-all duration-300",
                    selectedEngine === "bria"
                      ? "border-primary/50 bg-gradient-to-br from-primary/[0.09] via-card to-card shadow-lg shadow-primary/5 ring-1 ring-primary/20"
                      : "border-border/80 bg-card/75 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg"
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-base font-semibold"><span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><IconCpu size={19} /></span>{briaDisplayName}</div>
                      <p className="mt-1 text-sm text-muted-foreground">{briaDescription}</p>
                      <p className="mt-2 text-xs font-medium text-primary">每次处理消耗 {briaPointsCost} 积分</p>
                    </div>
                    <span className={cn("mt-1 size-4 rounded-full border flex items-center justify-center", selectedEngine === "bria" ? "border-foreground" : "border-muted-foreground/50")}>
                      {selectedEngine === "bria" && <span className="size-2 rounded-full bg-foreground" />}
                    </span>
                  </div>
                  <div className="mt-4 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-emerald-600 dark:text-emerald-400">可用</span>
                    <span>自动处理</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedEngine("nano")}
                  aria-pressed={selectedEngine === "nano"}
                  className={cn(
                    "group relative rounded-2xl border p-5 text-left transition-all duration-200",
                    selectedEngine === "nano"
                      ? "border-primary/50 bg-gradient-to-br from-primary/[0.09] via-card to-card shadow-lg shadow-primary/5 ring-1 ring-primary/20"
                      : "border-border/80 bg-card/75 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg"
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-base font-semibold"><span className="flex size-9 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500"><IconSparkles size={19} /></span>{nanoDisplayName}</div>
                      <p className="mt-1 text-sm text-muted-foreground">{nanoDescription}</p>
                      <p className="mt-2 text-xs font-medium text-primary">每次处理消耗 {nanoPointsCost} 积分</p>
                    </div>
                    <span className={cn("mt-1 size-4 rounded-full border flex items-center justify-center", selectedEngine === "nano" ? "border-foreground" : "border-muted-foreground/50")}>
                      {selectedEngine === "nano" && <span className="size-2 rounded-full bg-foreground" />}
                    </span>
                  </div>
                  <div className="mt-4 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-amber-700 dark:text-amber-400">即将推出</span>
                    <span>提示词与蒙版控制</span>
                  </div>
                </button>
              </div>

              {selectedEngine === "bria" ? (
                <div className="flex flex-col items-center gap-4 w-full rounded-2xl border border-dashed border-primary/25 bg-card/55 p-4 sm:p-6">
                  <FileSelector
                    filesListRef={filesListRef}
                    setState={setState}
                    className="w-full max-w-lg"
                  />
                  <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1.5"><IconShieldCheck size={14} className="text-emerald-500" /> 完整保留原图细节</span><span className="inline-flex items-center gap-1.5"><IconSparkles size={14} className="text-primary" /> 一键智能处理</span></div>
                </div>
              ) : (
                <div className="w-full rounded-2xl border border-primary/15 bg-card/80 p-5 shadow-xl shadow-primary/[0.03] backdrop-blur sm:p-7 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">Nano Banana 3 · 高级设置</h3>
                      <p className="mt-1 text-sm text-muted-foreground">自定义 AI 需要保留的图像细节。</p>
                    </div>
                    <span className="rounded-full border px-3 py-1 text-xs font-medium text-muted-foreground">仅供预览</span>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="nano-prompt" className="text-sm font-medium">自定义描述词</label>
                    <textarea
                      id="nano-prompt"
                      value={nanoPrompt}
                      onChange={(event) => setNanoPrompt(event.target.value)}
                      rows={3}
                      maxLength={1200}
                      placeholder="描述需要移除的内容，以及必须保留的部分……"
                      className="w-full resize-y rounded-xl border bg-background px-3 py-3 text-sm outline-none transition focus:border-foreground/50 focus:ring-2 focus:ring-foreground/10"
                    />
                    <p className="text-right text-xs text-muted-foreground">{nanoPrompt.length}/1200</p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <h4 className="text-sm font-medium">精细细节保留</h4>
                      <p className="mt-1 text-xs text-muted-foreground">选择需要完整保留的细节。</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {([
                        ["hair", "头发与细微发丝"],
                        ["transparent", "透明材质"],
                        ["texture", "原始颜色与纹理"],
                        ["text", "文字与标志"],
                        ["holes", "镂空与孔洞区域"],
                      ] as const).map(([value, label]) => (
                        <label key={value} className="flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm cursor-pointer hover:bg-muted/40">
                          <input
                            type="checkbox"
                            checked={preserveDetails.includes(value)}
                            onChange={(event) => setPreserveDetails((current) =>
                              event.target.checked
                                ? [...current, value]
                                : current.filter((item) => item !== value)
                            )}
                            className="size-4 accent-foreground"
                          />
                          {label}
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <h4 className="text-sm font-medium">蒙版编辑器</h4>
                      <p className="mt-1 text-xs text-muted-foreground">涂抹需要保留或移除的区域。引擎接入后即可启用交互式蒙版。</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_190px] gap-3">
                      <div className="min-h-44 rounded-xl border border-dashed bg-[linear-gradient(45deg,hsl(var(--muted))_25%,transparent_25%,transparent_75%,hsl(var(--muted))_75%),linear-gradient(45deg,hsl(var(--muted))_25%,transparent_25%,transparent_75%,hsl(var(--muted))_75%)] [background-position:0_0,8px_8px] [background-size:16px_16px] flex flex-col items-center justify-center text-center p-5">
                        <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-background/80 border text-muted-foreground">✳</div>
                        <p className="text-sm font-medium">蒙版预览区域</p>
                        <p className="mt-1 max-w-xs text-xs text-muted-foreground">Nano Banana 3 接入后，上传图片即可在此编辑蒙版。</p>
                      </div>
                      <div className="rounded-xl border p-3 space-y-4">
                        <div className="grid grid-cols-2 gap-2">
                          <button type="button" onClick={() => setMaskTool("brush")} className={cn("rounded-lg border px-2 py-2 text-xs font-medium", maskTool === "brush" ? "bg-foreground text-background border-foreground" : "hover:bg-muted")}>画笔 · 保留</button>
                          <button type="button" onClick={() => setMaskTool("eraser")} className={cn("rounded-lg border px-2 py-2 text-xs font-medium", maskTool === "eraser" ? "bg-foreground text-background border-foreground" : "hover:bg-muted")}>橡皮擦 · 移除</button>
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between text-xs"><label htmlFor="mask-brush-size" className="text-muted-foreground">画笔大小</label><span className="font-medium tabular-nums">{brushSize}px</span></div>
                          <input id="mask-brush-size" type="range" min="4" max="96" value={brushSize} onChange={(event) => setBrushSize(Number(event.target.value))} className="w-full accent-foreground" />
                        </div>
                        <p className="text-[11px] leading-relaxed text-muted-foreground">白色：编辑/移除 · 黑色：保留</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t pt-4">
                    <p className="text-xs leading-relaxed text-muted-foreground">Nano Banana 3 尚未接入。当前设置仅供预览，不会上传图片。</p>
                    <Button type="button" disabled className="shrink-0">即将推出</Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {state === "processing" && (
            <div className="flex w-full max-w-xl flex-col items-center gap-5 rounded-3xl border bg-card/80 px-6 py-12 text-center shadow-xl shadow-primary/5 backdrop-blur">
              {processingState === "uploading" && (
                <IconCloudUpload className="size-10 animate-bounce text-gray-800 dark:text-gray-200" />
              )}
              {processingState === "queued" && (
                <IconDots className="size-10 animate-pulse text-gray-800 dark:text-gray-200" />
              )}
              {processingState === "removing-bg" && (
                <IconLoader className="size-10 animate-spin text-gray-800 dark:text-gray-200" />
              )}
              <p className="text-lg font-medium">
                {processingState === "uploading" &&
                  (totalUploadCount > 1
                    ? `${t("uploading")} (${currentUploadIndex} / ${totalUploadCount})... ${uploadProgress}%`
                    : `${t("uploading")}... ${uploadProgress}%`)}
                {processingState === "queued" && t("queued")}
                {processingState === "removing-bg" && t("removing")}
              </p>
            </div>
          )}

          {state === "done" && (
            <div className="flex w-full flex-col items-center gap-6 rounded-3xl border border-emerald-500/20 bg-card/75 p-5 shadow-xl shadow-emerald-500/5 sm:p-8">
              <p className="text-lg font-medium">{t("done")}</p>
              <Button
                variant="secondary"
                className="hover:cursor-pointer"
                onClick={() => {
                  setProcessedImages([]);
                  setProcessingError("");
                  setProcessingState(null);
                  setState("idle");
                }}
              >
                <IconPlus size={18} />
                {t("newImages")}
              </Button>
              <div
                className={cn(
                  "grid gap-6 mt-4 w-full justify-center justify-items-center mx-auto",
                  processedImages.length === 1
                    ? "grid-cols-1"
                    : processedImages.length === 2
                      ? "grid-cols-1 sm:grid-cols-2"
                      : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                )}
                style={{
                  maxWidth:
                    processedImages.length === 1
                      ? "320px"
                      : processedImages.length === 2
                        ? "664px"
                        : "896px",
                }}
              >
                {processedImages.map(({ src, originalSrc, originalName, expiresAt }) => (
                  <ProcessedImageCard
                    key={src}
                    src={src}
                    originalSrc={originalSrc}
                    originalName={originalName}
                    expiresAt={expiresAt}
                  />
                ))}
              </div>
            </div>
          )}

          {state === "error" && (
            <div className="flex flex-col items-center gap-4">
              <IconAlertOctagon className="size-10 text-red-600" />
              <p className="text-lg font-medium">
                {processingError || t("errorTitle")}
              </p>
              <Button
                variant="secondary"
                onClick={() => {
                  setProcessingState(null);
                  setState("idle");
                }}
              >
                {t("tryAgain")}
              </Button>
            </div>
          )}
        </section>

        <section className="mt-16 flex w-full max-w-6xl flex-col items-center border-t border-border/70 py-10 sm:mt-20 sm:py-14">
          <div className="mb-7 flex w-full items-center justify-between gap-4">
            <div className="flex items-center gap-1.5">
              <IconHistory className="size-5 text-primary" />
              <h2 className="text-xl">{t("processedImages")} ({history.length})</h2>
            </div>
            {history.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                disabled={isDeletingAll}
                onClick={handleDeleteAllHistory}
                className="text-red-500 hover:text-red-600 hover:bg-red-500/10 cursor-pointer"
              >
                {isDeletingAll ? (
                  <IconLoader className="size-4 animate-spin" />
                ) : (
                  <IconTrash className="size-4" />
                )}
                <span>{t("deleteAll")}</span>
              </Button>
            )}
          </div>

          {isLoadingHistory && history.length === 0 ? (
            <div className="flex justify-center items-center py-10">
              <IconLoader className="size-8 animate-spin text-muted-foreground" />
            </div>
          ) : history.length === 0 ? (
            <div className="flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-border/80 bg-card/40 p-12 text-center text-muted-foreground">
              <IconHistory className="size-10 mb-2 opacity-50" />
              <p className="font-medium">{t("noHistory")}</p>
              <p className="text-sm mt-1">
                {t("historyHint")}
              </p>
            </div>
          ) : (
            <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {history.map((item) => (
                <HistoryCard
                  key={item.id}
                  item={item}
                  isShowingOriginal={showOriginalMap[item.id] ?? false}
                  onToggleOriginal={() =>
                    setShowOriginalMap((prev) => ({
                      ...prev,
                      [item.id]: !prev[item.id],
                    }))
                  }
                  onDeleteHistory={handleDeleteHistory}
                />
              ))}
            </div>
          )}
        </section>
      </main>
      <Footer showFriendLinks={false} alwaysShow showOnMobile />
    </>
  );
}
