"use client";

import axios from "axios";
import Link from "next/link";
import { showErrorDialog } from "@/components/GlobalErrorDialog";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { AnimatedThemeToggler } from "@workspace/ui/components/animated-theme-toggler";
import AvatarDropdown from "@/components/AvatarDropdown";
import { Button } from "@workspace/ui/components/button";
import HistoryCard from "@/app/workspace/_components/HistoryCard";
import FileSelector from "@/app/workspace/_components/FileSelector";
import NanoMaskEditor from "@/components/NanoMaskEditor";
import ProcessedImageCard from "@/app/workspace/_components/ProcessedImageCard";
import LanguageToggle from "@/components/LanguageToggle";
import MobileHeaderMenu from "@/components/MobileHeaderMenu";
import DynamicNavigation from "@/components/DynamicNavigation";
import SiteLogo from "@/components/SiteLogo";
import CheckinRewardButton from "@/components/CheckinRewardButton";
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
  IconPhoto,
  IconCpu,
  IconShieldCheck,
  IconChevronLeft,
  IconChevronRight,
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
  layers?: { url: string; label: string }[];
};

export default function App() {
  const router = useRouter();
  const { t } = useLanguage();
  const [state, setState] = useState<State>("idle");
  const [activeWorkspaceView, setActiveWorkspaceView] = useState(false);
  const [isMobileToolbarExpanded, setIsMobileToolbarExpanded] = useState(false);
  // Keep the processing flag separate so JSX branch narrowing does not make valid state checks impossible.
  const isProcessing = state === "processing";
  const [processingState, setProcessingState] = useState<
    "uploading" | "queued" | "removing-bg" | null
  >(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentUploadIndex, setCurrentUploadIndex] = useState(1);
  const [totalUploadCount, setTotalUploadCount] = useState(1);
  const [isUploading, setIsUploading] = useState(false);
  const filesListRef = useRef<File[]>([]);

  const [processedImages, setProcessedImages] = useState<
    { src: string; originalSrc?: string; originalName: string; expiresAt: string; label?: string }[]
  >([]);

  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [processingError, setProcessingError] = useState("");
  const errorScrollPositionRef = useRef<number | null>(null);
  const processingScrollPositionRef = useRef<number | null>(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isDeletingAll, setIsDeletingAll] = useState(false);
  const [pointsBalance, setPointsBalance] = useState(0);
  const [briaPointsCost, setBriaPointsCost] = useState(1);
  const [nanoPointsCost, setNanoPointsCost] = useState(1);
  const [nanoSizePointsCosts, setNanoSizePointsCosts] = useState<Record<"1K" | "2K" | "4K" | "8K", number>>({ "1K": 1, "2K": 1, "4K": 1, "8K": 1 });
  const [briaApiEnabled, setBriaApiEnabled] = useState(true);
  const [nanoApiEnabled, setNanoApiEnabled] = useState(true);
  const [briaDisplayName, setBriaDisplayName] = useState("Bria RMBG 3.0");
  const [briaDescription, setBriaDescription] = useState("快速一键智能抠图，精准识别主体并保留边缘细节。");
  const [nanoDisplayName, setNanoDisplayName] = useState("Nano Banana 3");
  const [nanoDescription, setNanoDescription] = useState("AI 精细抠图，支持自定义描述词与透明背景。");
  const [workspaceUploadHint, setWorkspaceUploadHint] = useState("点击下方区域或拖放图片，开始处理。");
  const [workspaceIntroText, setWorkspaceIntroText] = useState("专注于精准抠图、保留细节与高品质图像处理的创作空间。");
  const [isAdmin, setIsAdmin] = useState(false);
  const [showOriginalMap, setShowOriginalMap] = useState<Record<string, boolean>>({});
  const [selectedEngine, setSelectedEngine] = useState<"bria" | "nano">("bria");
  const [showInsufficientPoints, setShowInsufficientPoints] = useState(false);
  const [showNanoTimeout, setShowNanoTimeout] = useState(false);
  const [nanoElapsedSeconds, setNanoElapsedSeconds] = useState(0);
  const [nanoImageSize, setNanoImageSize] = useState<"1K" | "2K" | "4K" | "8K">("2K");
  const [isNanoSizeMenuOpen, setIsNanoSizeMenuOpen] = useState(false);
  const [nanoMode, setNanoMode] = useState<"background" | "layers">("background");
  const [nanoProvider, setNanoProvider] = useState<"grsai" | "bananaapi">("grsai");
  const [nanoLayerSelection, setNanoLayerSelection] = useState<"auto" | "manual">("auto");
  const [nanoNumLayers, setNanoNumLayers] = useState<"3" | "4" | "5" | "6">("3");
  const [nanoLayerPrompts, setNanoLayerPrompts] = useState(["背景", "主体人物或产品", "文字与标志", "装饰元素", "前景物件", "其他细节"]);
  const [nanoMaskFile, setNanoMaskFile] = useState<File | null>(null);
  const [nanoCustomPrompt, setNanoCustomPrompt] = useState("");
  const [isNanoPromptFocused, setIsNanoPromptFocused] = useState(false);
  const [nanoFileCount, setNanoFileCount] = useState(0);
  const [preserveDetails, setPreserveDetails] = useState(["hair", "transparent", "texture", "text", "holes"]);

  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    setActiveWorkspaceView(new URLSearchParams(window.location.search).get("view") === "cutout");
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/site-settings", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : { siteName: "Nobe" })
      .then((settings: { siteName?: string }) => {
        if (active) document.title = `工作台 - ${settings.siteName?.trim() || "Nobe"}`;
      })
      .catch(() => {
        if (active) document.title = "工作台 - Nobe";
      });
    return () => { active = false; };
  }, []);

  const fetchPoints = async () => {
    try {
      const res = await axios.get("/api/account/points");
      const balance = Number(res.data.balance) || 0;
      setPointsBalance(balance);
      setBriaPointsCost(Math.max(0, Number(res.data.briaPointsCost ?? res.data.pointsPerImage ?? 1)));
      setNanoPointsCost(Math.max(0, Number(res.data.nanoPointsCost ?? 1)));
      const sizeCosts = res.data.nanoSizePointsCosts || {};
      setNanoSizePointsCosts({ "1K": Math.max(0, Number(sizeCosts["1K"] ?? res.data.nanoPointsCost ?? 1)), "2K": Math.max(0, Number(sizeCosts["2K"] ?? res.data.nanoPointsCost ?? 1)), "4K": Math.max(0, Number(sizeCosts["4K"] ?? res.data.nanoPointsCost ?? 1)), "8K": Math.max(0, Number(sizeCosts["8K"] ?? res.data.nanoPointsCost ?? 1)) });
      const briaEnabled = res.data.briaApiEnabled !== false;
      const nanoEnabled = res.data.nanoApiEnabled !== false;
      setBriaApiEnabled(briaEnabled);
      setNanoApiEnabled(nanoEnabled);
      setSelectedEngine((current) => current === "bria" && !briaEnabled && nanoEnabled ? "nano" : current === "nano" && !nanoEnabled && briaEnabled ? "bria" : current);
      setBriaDisplayName(typeof res.data.briaDisplayName === "string" ? res.data.briaDisplayName : "Bria RMBG 3.0");
      setBriaDescription(typeof res.data.briaDescription === "string" ? res.data.briaDescription : "快速一键智能抠图，精准识别主体并保留边缘细节。");
      setNanoDisplayName(typeof res.data.nanoDisplayName === "string" ? res.data.nanoDisplayName : "Nano Banana 3");
      setNanoDescription(typeof res.data.nanoDescription === "string" ? res.data.nanoDescription : "AI 精细抠图，支持自定义描述词与透明背景。");
      setNanoProvider(res.data.nanoProvider === "bananaapi" ? "bananaapi" : "grsai");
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

  useEffect(() => {
    if (state !== "error") return;
    showErrorDialog(processingError || t("errorTitle"));
    setProcessingState(null);
    setState("idle");
  }, [state, processingError, t]);

  useLayoutEffect(() => {
    const scrollPosition = state === "error"
      ? errorScrollPositionRef
      : state === "processing"
        ? processingScrollPositionRef
        : null;
    if (!scrollPosition || scrollPosition.current === null) return;
    const scrollY = scrollPosition.current;
    window.scrollTo({ top: scrollY, left: 0, behavior: "instant" });
    scrollPosition.current = null;
  }, [state]);

  const uploadFiles = async (files: File[]) => {
    setIsUploading(true);
    setProcessingError("");
    setUploadProgress(0);
    setTotalUploadCount(files.length);
    setCurrentUploadIndex(1);
    const completed: { src: string; originalSrc?: string; originalName: string; expiresAt: string; label?: string }[] = [];
    let pendingNanoTaskId = "";

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!file) continue;
        setCurrentUploadIndex(i + 1);
        setUploadProgress(0);
        setProcessingState("uploading");

        const form = new FormData();
        form.append("file", file);
        const localTaskId = crypto.randomUUID();
        form.append("taskId", localTaskId);
        if (selectedEngine === "nano") pendingNanoTaskId = `nano_${localTaskId}`;
        if (selectedEngine === "nano") {
          const detailLabels: Record<string, string> = {
            hair: "细微发丝与飘散的头发",
            transparent: "透明及半透明材质",
            texture: "原始颜色与纹理",
            text: "所有文字、标志与字样",
            holes: "所有镂空、孔洞与负空间",
          };
          const selectedDetails = preserveDetails.map((item) => detailLabels[item]).filter(Boolean);
          const detailPrompt = selectedDetails.length
            ? `请完整保留以下细节：${selectedDetails.join("、")}。`
            : "";
          form.append("mode", nanoMode);
          form.append("prompt", nanoCustomPrompt.trim());
          form.append("imageSize", nanoProvider === "grsai" && nanoImageSize === "8K" ? "4K" : nanoImageSize);
          form.append("layerSelection", nanoLayerSelection);
          form.append("numLayers", nanoNumLayers);
          form.append("layerPrompts", JSON.stringify(nanoLayerPrompts.slice(0, Number(nanoNumLayers))));
          if (nanoProvider === "bananaapi" && nanoMode === "background" && nanoMaskFile) form.append("mask", nanoMaskFile);
        }
        const endpoint = selectedEngine === "nano" ? "/api/process/nano" : "/api/process";
        const response = await axios.post(endpoint, form, {
          timeout: 540000,
          onUploadProgress: (event) => {
            if (event.total) {
              setUploadProgress(Math.round((event.loaded / event.total) * 100));
              if (event.loaded >= event.total) setProcessingState("removing-bg");
            }
          },
        });

        const image = response.data.image;
        if (!image?.resultUrl) throw new Error("The processing service returned no image.");
        const expiresAt = image.expiresAt || new Date(new Date(image.createdAt).getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
        if (selectedEngine === "nano" && nanoMode === "layers" && Array.isArray(image.layers) && image.layers.length > 0) {
          image.layers.forEach((layer: { url: string; label?: string }, index: number) => {
            completed.push({ src: layer.url, originalSrc: image.sourceUrl, originalName: image.originalName || file.name, expiresAt, label: layer.label || `图层 ${index + 1}` });
          });
        } else {
          completed.push({ src: image.resultUrl, originalSrc: image.sourceUrl, originalName: image.originalName || file.name, expiresAt });
        }
        setProcessedImages([...completed]);
      }

      setProcessedImages(completed);
      await fetchPoints();
      setProcessingState(null);
      setState("done");
    } catch (error) {
      console.error("Image processing failed:", error);
      await fetchPoints();
      if (axios.isAxiosError(error) && error.response?.status === 402) {
        setShowInsufficientPoints(true);
        setProcessingError("");
        setProcessingState(null);
        setState("idle");
      } else {
        const timeoutMessage = error instanceof Error ? error.message : "";
        const isProcessingTimeout = (
          (axios.isAxiosError(error) && (
            error.code === "ECONNABORTED" ||
            error.code === "ETIMEDOUT" ||
            error.response?.status === 504
          )) ||
          /timeout|timed out|超时/i.test(timeoutMessage)
        );
        if (isProcessingTimeout) {
          // Nano requests may still be running at the provider; recover the original task.
          if (selectedEngine === "nano" && pendingNanoTaskId) {
            for (let attempt = 0; attempt < 90; attempt++) {
              try {
                const statusResponse = await axios.get("/api/process/nano/status", {
                  params: { taskId: pendingNanoTaskId },
                  timeout: 20000,
                });
                const task = statusResponse.data?.task;
                if (["succeeded", "saved"].includes(task?.status) && Array.isArray(task.resultUrls) && task.resultUrls.length > 0) {
                  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
                  const imageId = pendingNanoTaskId.replace(/^nano_/, "");
                  task.resultUrls.forEach((_: string, index: number) => {
                    completed.push({
                      src: index === 0 ? `/api/images/${imageId}?variant=result` : `/api/images/${imageId}?variant=layer&index=${index}`,
                      originalSrc: `/api/images/${imageId}?variant=source`,
                      originalName: files[0]?.name || "Nano Banana 3",
                      expiresAt,
                      label: task.resultUrls.length > 1 ? `图层 ${index + 1}` : undefined,
                    });
                  });
                  setProcessedImages(completed);
                  await fetchHistory();
                  setShowNanoTimeout(false);
                  setProcessingState(null);
                  setState("done");
                  await fetchPoints();
                  return;
                }
                if (task?.status === "failed") {
                  errorScrollPositionRef.current = window.scrollY;
                  setProcessingError("GrsAI 已确认任务失败，请联系管理员核查本次积分。");
                  setShowNanoTimeout(false);
                  setProcessingState(null);
                  setState("error");
                  return;
                }
              } catch (statusError) {
                console.error("Nano task recovery check failed:", statusError);
              }
              await new Promise((resolve) => setTimeout(resolve, 4000));
            }
          }
          setShowNanoTimeout(true);
          setProcessingError("");
          setProcessingState(null);
          setState("idle");
        } else {
          errorScrollPositionRef.current = window.scrollY;
          const responseData = axios.isAxiosError(error) ? error.response?.data : null;
          const message = typeof responseData?.error === "string"
            ? responseData.error
            : typeof responseData?.message === "string"
              ? responseData.message
              : null;
          const diagnosticMessage = axios.isAxiosError(error)
            ? error.response
              ? `请求失败（HTTP ${error.response.status}）：${message || error.message}`
              : `上传请求未能连接服务器：${error.message}。请检查网络连接、服务器状态及上传文件大小。`
            : error instanceof Error
              ? error.message
              : t("errorTitle");
          setProcessingError(message || diagnosticMessage);
          setState("error");
        }
      }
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
    const handlePointsUpdated = () => { void fetchPoints(); };
    window.addEventListener("nobe:points-updated", handlePointsUpdated);
    return () => window.removeEventListener("nobe:points-updated", handlePointsUpdated);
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
    if (state !== "processing" || selectedEngine !== "nano") {
      setNanoElapsedSeconds(0);
      return;
    }
    const startedAt = Date.now();
    const timer = window.setInterval(() => setNanoElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [state, selectedEngine]);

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
          errorScrollPositionRef.current = window.scrollY;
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
      <header className="sticky top-0 z-[100] w-full max-w-full border-b border-sky-100/80 bg-white/95 px-4 py-2.5 shadow-[0_10px_35px_-28px_rgba(25,118,210,.45)] backdrop-blur-2xl dark:border-white/10 dark:bg-[#081827]/95 sm:px-6 md:py-3 xl:px-8 md:[&_*]:font-sans" style={{ zIndex: 100 }}>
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
                <CheckinRewardButton authenticated />
                <span className="inline-flex items-center rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-sm font-semibold tabular-nums text-primary whitespace-nowrap">{t("points")}: {pointsBalance}</span>
                <Link href="/recharge" className="inline-flex items-center rounded-full border border-primary/20 bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground whitespace-nowrap transition hover:opacity-90">充值</Link>
                {isAdmin && (
                  <Link href="/admin" className="inline-flex items-center rounded-lg border border-[#292929] bg-[#111111] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:border-[#444444] hover:bg-[#242424] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#777777] focus-visible:ring-offset-2">
                    {t("adminTitle")}
                  </Link>
                )}
              </div>
              <AvatarDropdown session={session} />
              <CheckinRewardButton variant="mobile" authenticated />
              <MobileHeaderMenu authMode="authenticated" surface="app" isAdmin={isAdmin} pointsBalance={pointsBalance} />
            </div>
          </div>
        </div>
      </header>

      <main className="relative isolate flex min-w-0 max-w-full min-h-[calc(100vh-70px)] w-full overflow-hidden bg-[#f3f8fe] dark:bg-[#071321]">
        <aside className={cn("sticky top-[68px] relative flex h-[calc(100vh-68px)] shrink-0 flex-col items-center gap-3 border-r border-sky-100/80 bg-white py-6 shadow-[10px_0_35px_-32px_rgba(25,118,210,.45)] transition-[width,padding] duration-200 dark:border-white/10 dark:bg-[#0b1b2b] sm:w-60 sm:items-stretch sm:px-4", isMobileToolbarExpanded ? "w-36 px-2" : "w-14 px-1") }>
          <button type="button" onClick={() => setIsMobileToolbarExpanded((expanded) => !expanded)} className="absolute -right-3 top-4 z-30 flex size-6 items-center justify-center rounded-full border border-sky-200 bg-white text-sky-700 shadow-md transition hover:bg-sky-50 dark:border-white/15 dark:bg-[#13283b] dark:text-sky-200 dark:hover:bg-white/10 sm:hidden" aria-label={isMobileToolbarExpanded ? "收起工具栏" : "展开工具栏"} title={isMobileToolbarExpanded ? "收起工具栏" : "展开工具栏"}>
            {isMobileToolbarExpanded ? <IconChevronLeft size={15} /> : <IconChevronRight size={15} />}
          </button>
          <button type="button" onClick={() => { setActiveWorkspaceView(false); router.replace("/workspace"); }} className={cn("flex items-center justify-center gap-3 rounded-xl px-2 py-3 text-sm font-medium transition sm:justify-start sm:px-3", !activeWorkspaceView ? "bg-gradient-to-r from-[#e8f4ff] to-[#f0edff] text-[#176db9] shadow-sm dark:from-sky-400/15 dark:to-violet-400/10 dark:text-sky-300" : "text-muted-foreground hover:bg-sky-50 hover:text-[#176db9] dark:hover:bg-white/5")} aria-current={!activeWorkspaceView ? "page" : undefined}>
            <IconSparkles size={20} /><span className={cn("sm:inline", isMobileToolbarExpanded ? "inline" : "hidden")}>工作台首页</span>
          </button>
          <button type="button" onClick={() => { setActiveWorkspaceView(true); router.push("/workspace?view=cutout"); }} className={cn("flex items-center justify-center gap-3 rounded-xl px-2 py-3 text-sm font-medium transition sm:justify-start sm:px-3", activeWorkspaceView ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground")} aria-current={activeWorkspaceView ? "page" : undefined}>
            <IconPhoto size={20} /><span className={cn("sm:inline", isMobileToolbarExpanded ? "inline" : "hidden")}>图片抠图</span>
          </button>
        </aside>
        <div className="min-w-0 flex-1 overflow-x-hidden">
        {!activeWorkspaceView ? (
          <div className="min-h-[calc(100vh-70px)] w-full bg-[radial-gradient(ellipse_at_75%_0%,rgba(56,166,245,.16),transparent_42%)] px-4 py-7 sm:px-8 sm:py-10">
            <div className="mx-auto max-w-6xl space-y-8">
              <div className="relative overflow-hidden rounded-[30px] bg-gradient-to-br from-[#0e5ea8] via-[#1976d2] to-[#6b78dc] px-6 py-8 text-white shadow-[0_28px_80px_-36px_rgba(25,118,210,.55)] sm:px-9 sm:py-10">
                <div className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full border-[36px] border-white/10" />
                <div className="pointer-events-none absolute -bottom-28 right-1/4 size-64 rounded-full bg-violet-300/20 blur-3xl" />
                <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                  <div className="max-w-2xl">
                    <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[.18em]"><IconSparkles size={14}/> NOBE CREATIVE STUDIO</span>
                    <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">{workspaceUploadHint}</h1>
                    <p className="mt-3 max-w-xl text-sm leading-6 text-white/80">{workspaceIntroText}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur">
                    <span className="grid size-10 place-items-center rounded-xl bg-white/15"><IconSparkles size={20}/></span>
                    <div><p className="text-xs text-white/70">当前可用积分</p><p className="text-2xl font-bold tabular-nums">{pointsBalance.toLocaleString()}</p></div>
                    <Link href="/recharge" className="ml-2 rounded-xl bg-white px-3 py-2 text-xs font-bold text-[#176db9] transition hover:bg-sky-50">充值</Link>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-end justify-between gap-3">
                <div><p className="text-xs font-bold uppercase tracking-[.18em] text-sky-600">START CREATING</p><h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">选择你的创作工具</h2><p className="mt-1 text-sm text-muted-foreground">选择 AI 引擎，进入专属图像处理工作区。</p></div>
                <div className="rounded-xl border border-sky-100 bg-white px-4 py-2 text-sm text-slate-600 shadow-sm dark:border-white/10 dark:bg-[#102235] dark:text-slate-300"><span className="font-semibold text-slate-900 dark:text-white">{history.length}</span> 张历史处理图片</div>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                {briaApiEnabled && <button type="button" onClick={() => { setSelectedEngine("bria"); setActiveWorkspaceView(true); router.push("/workspace?view=cutout"); }} className="group relative overflow-hidden rounded-[26px] border border-sky-100 bg-white p-6 text-left shadow-[0_18px_55px_-38px_rgba(25,118,210,.3)] transition duration-300 hover:-translate-y-1 hover:border-sky-300 hover:shadow-[0_28px_65px_-38px_rgba(25,118,210,.42)] dark:border-white/10 dark:bg-[#102235] sm:p-8">
                  <div className="pointer-events-none absolute -right-10 -top-12 size-44 rounded-full bg-sky-100/80 blur-2xl transition group-hover:bg-sky-200/80 dark:bg-sky-400/10"/>
                  <div className="relative flex items-start justify-between gap-4"><span className="grid size-14 place-items-center rounded-2xl bg-sky-100 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300"><IconCpu size={27}/></span><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">已启用</span></div>
                  <div className="relative mt-6"><h3 className="text-xl font-bold text-slate-900 dark:text-white">{briaDisplayName}</h3><p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">{briaDescription}</p></div>
                  <div className="relative mt-7 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-white/10"><span className="text-sm font-semibold text-sky-700 dark:text-sky-300">每次处理 {briaPointsCost} 积分</span><span className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-sky-500/20">开始抠图 <IconPhoto size={17}/></span></div>
                </button>}
                {nanoApiEnabled && <button type="button" onClick={() => { setSelectedEngine("nano"); setActiveWorkspaceView(true); router.push("/workspace?view=cutout"); }} className="group relative overflow-hidden rounded-[26px] border border-violet-100 bg-white p-6 text-left shadow-[0_18px_55px_-38px_rgba(115,91,190,.25)] transition duration-300 hover:-translate-y-1 hover:border-violet-300 hover:shadow-[0_28px_65px_-38px_rgba(115,91,190,.38)] dark:border-white/10 dark:bg-[#102235] sm:p-8">
                  <div className="pointer-events-none absolute -right-10 -top-12 size-44 rounded-full bg-violet-100/80 blur-2xl transition group-hover:bg-violet-200/80 dark:bg-violet-400/10"/>
                  <div className="relative flex items-start justify-between gap-4"><span className="grid size-14 place-items-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-400/15 dark:text-violet-300"><IconSparkles size={27}/></span><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">已启用</span></div>
                  <div className="relative mt-6"><h3 className="text-xl font-bold text-slate-900 dark:text-white">{nanoDisplayName}</h3><p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">{nanoDescription}</p></div>
                  <div className="relative mt-7 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-white/10"><span className="text-sm font-semibold text-violet-700 dark:text-violet-300">支持智能抠图 · 图层拆分</span><span className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-violet-500/20">开始创作 <IconSparkles size={17}/></span></div>
                </button>}
                {!briaApiEnabled && !nanoApiEnabled && <div className="col-span-full rounded-2xl border border-dashed border-sky-200 bg-white/70 p-10 text-center text-sm text-muted-foreground dark:border-white/10 dark:bg-white/[0.03]">当前暂无开放的图像处理 API，请稍后再来。</div>}
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-2xl border border-sky-100 bg-white/80 p-5 dark:border-white/10 dark:bg-[#102235]"><p className="text-xs font-semibold text-slate-500">工作流程</p><p className="mt-2 font-semibold text-slate-900 dark:text-white">上传图片</p><p className="mt-1 text-sm text-muted-foreground">支持常见图片格式，快速添加创作素材。</p></div>
                <div className="rounded-2xl border border-sky-100 bg-white/80 p-5 dark:border-white/10 dark:bg-[#102235]"><p className="text-xs font-semibold text-slate-500">AI 智能处理</p><p className="mt-2 font-semibold text-slate-900 dark:text-white">精细识别主体</p><p className="mt-1 text-sm text-muted-foreground">按所选引擎完成抠图、细节优化或图层拆分。</p></div>
                <div className="rounded-2xl border border-sky-100 bg-white/80 p-5 dark:border-white/10 dark:bg-[#102235]"><p className="text-xs font-semibold text-slate-500">结果管理</p><p className="mt-2 font-semibold text-slate-900 dark:text-white">保存与下载</p><p className="mt-1 text-sm text-muted-foreground">处理完成后可下载结果，也可在历史记录中管理。</p></div>
              </div>
            </div>
          </div>
        ) : (
        <div className="relative isolate flex min-w-0 max-w-full flex-col items-center min-h-[calc(100vh-70px)] w-full overflow-hidden bg-[radial-gradient(ellipse_at_50%_0%,rgba(56,166,245,.16),transparent_48%)] px-3 py-5 sm:px-6 md:px-8 md:py-9">
        <section className="flex min-w-0 max-w-full flex-col items-center w-full max-w-5xl min-h-100">
          {(state === "idle" || (selectedEngine === "nano" && (state === "processing" || state === "done" || state === "error"))) && (
            <div className="flex w-full max-w-6xl flex-col items-stretch gap-7 rounded-[28px] border border-white/90 bg-white p-4 shadow-[0_28px_90px_-48px_rgba(25,118,210,.38)] ring-1 ring-sky-100/70 sm:p-6 md:gap-8 md:p-8 dark:border-white/10 dark:bg-[#102235] dark:ring-white/10 md:[&_*]:font-sans">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-primary"><IconSparkles size={14} /> NOBE 创意工作室</div>
                  <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{workspaceUploadHint}</h1>
                  <p className="max-w-xl text-sm leading-5 text-muted-foreground">{workspaceIntroText}</p>
                </div>
                
              </div>

              {(briaApiEnabled || nanoApiEnabled) ? (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 w-full">
                {briaApiEnabled && <button
                  type="button"
                  onClick={() => setSelectedEngine("bria")}
                  aria-pressed={selectedEngine === "bria"}
                  className={cn(
                    "group relative overflow-hidden rounded-2xl border p-5 text-left transition-all duration-300 sm:p-6",
                    selectedEngine === "bria"
                      ? "border-primary/50 bg-gradient-to-br from-primary/[0.09] via-card to-card shadow-lg shadow-primary/5 ring-1 ring-primary/20"
                      : "border-border/80 bg-card/75 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg"
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-base font-semibold"><span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary"><IconCpu size={19} /></span>{briaDisplayName}</div>
                      <p className="mt-1 text-sm text-muted-foreground">{briaDescription}</p>
                      <p className="mt-2 text-xs font-medium text-primary">每次处理消耗 {briaPointsCost} 积分</p>
                    </div>
                    <span className={cn("mt-1 size-4 rounded-full border flex items-center justify-center", selectedEngine === "bria" ? "border-foreground" : "border-muted-foreground/50")}>
                      {selectedEngine === "bria" && <span className="size-2 rounded-full bg-foreground" />}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-emerald-600 dark:text-emerald-400">可用</span>
                    <span>自动处理</span>
                  </div>
                </button>}

                {nanoApiEnabled && <button
                  type="button"
                  onClick={() => setSelectedEngine("nano")}
                  aria-pressed={selectedEngine === "nano"}
                  className={cn(
                    "group relative rounded-xl border p-4 text-left transition-all duration-200",
                    selectedEngine === "nano"
                      ? "border-primary/50 bg-gradient-to-br from-primary/[0.09] via-card to-card shadow-lg shadow-primary/5 ring-1 ring-primary/20"
                      : "border-border/80 bg-card/75 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg"
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-base font-semibold"><span className="flex size-9 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500"><IconSparkles size={19} /></span>{nanoDisplayName}</div>
                      <p className="mt-1 text-sm text-muted-foreground">{nanoDescription}</p>
                      <p className="mt-2 text-xs font-medium text-primary">当前尺寸 {nanoImageSize} · 消耗 {nanoSizePointsCosts[nanoImageSize]} 积分</p>
                    </div>
                    <span className={cn("mt-1 size-4 rounded-full border flex items-center justify-center", selectedEngine === "nano" ? "border-foreground" : "border-muted-foreground/50")}>
                      {selectedEngine === "nano" && <span className="size-2 rounded-full bg-foreground" />}
                    </span>
                  </div>
                  <div className="mt-4 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-emerald-700 dark:text-emerald-400">可用</span>
                    <span>智能抠图 · 图层拆分</span>
                  </div>
                </button>}
              </div>
              ) : (
                <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                  当前暂无开放的图像处理 API，请稍后再来。
                </div>
              )}

              {(selectedEngine === "bria" && briaApiEnabled) || (!nanoApiEnabled && briaApiEnabled) ? (
                <div className="flex flex-col items-center gap-3 w-full rounded-xl border border-dashed border-primary/25 bg-card/55 p-3 sm:p-4">
                  <FileSelector
                    filesListRef={filesListRef}
                    setState={setState}
                    className="w-full max-w-lg"
                  />
                  <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1.5"><IconShieldCheck size={14} className="text-emerald-500" /> 完整保留原图细节</span><span className="inline-flex items-center gap-1.5"><IconSparkles size={14} className="text-primary" /> 一键智能处理</span></div>
                </div>
              ) : nanoApiEnabled && !isProcessing ? (
                <div className="w-full rounded-[24px] border border-sky-100 bg-white p-5 shadow-[0_18px_55px_-38px_rgba(25,118,210,.28)] sm:p-7 space-y-5 dark:border-white/10 dark:bg-[#102235]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">Nano Banana 3 · 高级设置</h3>
                      <p className="mt-1 text-sm text-muted-foreground">支持智能抠图与图层拆分，保留主体细节并输出透明背景。</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <FileSelector
                      filesListRef={filesListRef}
                      setState={setState}
                      showContinue={false}
                      onFilesChange={setNanoFileCount}
                      singleImageMode
                      className="w-full"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">处理模式</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" onClick={() => setNanoMode("background")} aria-pressed={nanoMode === "background"} className={cn("rounded-xl border px-3 py-3 text-left transition", nanoMode === "background" ? "border-primary bg-primary/5 ring-1 ring-primary/20" : "bg-background hover:bg-muted/40")}>
                        <span className="block text-sm font-semibold">智能抠图</span>
                        <span className="mt-1 block text-xs text-muted-foreground">移除背景，保留完整主体</span>
                      </button>
                      <button type="button" onClick={() => setNanoMode("layers")} aria-pressed={nanoMode === "layers"} className={cn("rounded-xl border px-3 py-3 text-left transition", nanoMode === "layers" ? "border-primary bg-primary/5 ring-1 ring-primary/20" : "bg-background hover:bg-muted/40")}>
                        <span className="block text-sm font-semibold">图层拆分</span>
                        <span className="mt-1 block text-xs text-muted-foreground">将独立元素拆成透明图层</span>
                      </button>
                    </div>
                    {nanoMode === "layers" && <div className="space-y-3 rounded-xl border bg-muted/20 p-3">
                    <p className="text-xs leading-relaxed text-muted-foreground">{nanoLayerSelection === "auto" ? "一键智能拆分图层，某些图片可能拆分得不够精细。" : "手动描述需要拆分的图层，最高支持一张图片拆分 6 层，适合对图片要求精细度高的用户。"}</p>
                    {nanoProvider === "bananaapi" ? <>
                      <div className="grid grid-cols-2 gap-2">
                        <button type="button" onClick={() => setNanoLayerSelection("auto")} className={cn("rounded-lg border px-3 py-2 text-sm", nanoLayerSelection === "auto" ? "border-primary bg-primary/5" : "bg-background")}>智能模式</button>
                        <button type="button" onClick={() => setNanoLayerSelection("manual")} className={cn("rounded-lg border px-3 py-2 text-sm", nanoLayerSelection === "manual" ? "border-primary bg-primary/5" : "bg-background")}>手动指定图层</button>
                      </div>
                      {nanoLayerSelection === "manual" && <>
                        <label className="block text-sm font-medium">返回图层数量
                          <select value={nanoNumLayers} onChange={e=>setNanoNumLayers(e.target.value as "3"|"4"|"5"|"6")} className="mt-1 w-full rounded-lg border bg-background px-3 py-2"><option value="3">3 层</option><option value="4">4 层</option><option value="5">5 层</option><option value="6">6 层</option></select>
                        </label>
                        <div className="space-y-2">{nanoLayerPrompts.slice(0,Number(nanoNumLayers)).map((prompt,index)=><label key={index} className="block text-xs font-medium">第 {index+1} 层描述
                          <input value={prompt} maxLength={500} onChange={e=>setNanoLayerPrompts(current=>current.map((item,i)=>i===index?e.target.value:item))} placeholder={index===0?"背景层":`描述第 ${index+1} 层需要保留的内容`} className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm"/>
                        </label>)}</div>
                      </>}
                    </> : <p className="text-xs text-amber-600">当前使用 GrsAI。智能拆分可用；手动图层数量与逐层描述需要切换到 BananaAPI。</p>}
                  </div>}
                  {nanoProvider === "bananaapi" && nanoMode === "background" && <NanoMaskEditor sourceFile={nanoFileCount > 0 ? filesListRef.current[0] || null : null} onMaskChange={setNanoMaskFile} />}
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="nano-custom-prompt" className="text-sm font-medium">{nanoMaskFile ? "局部修改描述词（选填）" : "描述词（选填）"}</label>
                    <textarea
                      id="nano-custom-prompt"
                      value={nanoCustomPrompt}
                      onChange={(event) => setNanoCustomPrompt(event.target.value)}
                      onFocus={() => setIsNanoPromptFocused(true)}
                      onBlur={() => setIsNanoPromptFocused(false)}
                      placeholder={isNanoPromptFocused ? "" : nanoMode === "layers"
                        ? "例如：请将人物、汽车、文字和装饰元素分别拆分为独立图层，每个图层输出透明 PNG，并保持原图中的位置和比例。"
                        : nanoMaskFile ? "例如：将蒙版标记区域替换为纯白背景，蒙版以外的内容保持不变。" : "例如：请保留人物的发丝、衣物边缘和透明饰品，移除背景，不要改变主体的任何细节。"}
                      rows={3}
                      maxLength={4000}
                      className="w-full resize-y rounded-xl border bg-background px-3 py-2.5 text-sm leading-6 outline-none transition placeholder:text-muted-foreground/70 focus:border-foreground/50 focus:ring-2 focus:ring-foreground/10"
                    />
                    <p className="text-xs text-muted-foreground">可填写希望 AI 特别处理的内容；留空时将使用系统默认指令。</p>
                  </div>


                  <div className="space-y-2">
                    <label htmlFor="nano-image-size" className="text-sm font-medium">输出尺寸</label>
                    <div className="relative w-full">
                      <button
                        id="nano-image-size"
                        type="button"
                        aria-haspopup="listbox"
                        aria-expanded={isNanoSizeMenuOpen}
                        onClick={() => setIsNanoSizeMenuOpen((open) => !open)}
                        className="flex w-full items-center justify-between rounded-xl border bg-background px-3 py-2.5 text-left text-sm outline-none transition hover:bg-muted/40 focus:border-foreground/50 focus:ring-2 focus:ring-foreground/10"
                      >
                        <span>{nanoImageSize} · {nanoImageSize === "1K" ? "标准" : nanoImageSize === "2K" ? "高清" : nanoImageSize === "4K" ? "超高清" : "极致超高清"}（{nanoSizePointsCosts[nanoImageSize]} 积分）</span>
                        <svg className={cn("ml-3 size-4 shrink-0 transition-transform", isNanoSizeMenuOpen && "rotate-180")} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
                      </button>
                      {isNanoSizeMenuOpen && (
                        <>
                          <button type="button" aria-label="关闭尺寸选项" className="fixed inset-0 z-30 cursor-default" onClick={() => setIsNanoSizeMenuOpen(false)} />
                          <div role="listbox" aria-labelledby="nano-image-size" className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border bg-popover p-1.5 text-popover-foreground shadow-xl shadow-black/10">
                            {([
                              ["1K", "标准"],
                              ["2K", "高清"],
                              ["4K", "超高清"],
                              ...(nanoProvider === "bananaapi" ? [["8K", "极致超高清"]] : []),
                            ] as ["1K" | "2K" | "4K" | "8K", string][]).map(([size, label]) => (
                              <button
                                key={size}
                                type="button"
                                role="option"
                                aria-selected={nanoImageSize === size}
                                onClick={() => { setNanoImageSize(size); setIsNanoSizeMenuOpen(false); }}
                                className={cn("flex w-full items-center justify-between rounded-xl px-3 py-3 text-left text-sm transition hover:bg-muted/70", nanoImageSize === size && "bg-primary/10 font-semibold text-primary")}
                              >
                                <span>{size} · {label}</span>
                                <span className="rounded-md bg-primary/10 px-2 py-1 text-xs font-semibold tabular-nums text-primary">{nanoSizePointsCosts[size]} 积分</span>
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">下拉选项已显示对应积分，提交时按所选尺寸扣除。</p>
                  </div>

                  {nanoMode === "background" && <div className="space-y-3">
                    <div>
                      <h4 className="text-sm font-medium">精细细节保留</h4>
                      <p className="mt-1 text-xs text-muted-foreground">选择需要完整保留的细节。</p>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {([
                        ["hair", "头发与细微发丝"],
                        ["transparent", "透明材质"],
                        ["texture", "原始颜色与纹理"],
                        ["text", "文字与标志"],
                        ["holes", "镂空与孔洞区域"],
                      ] as const).map(([value, label]) => (
                        <label key={value} className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm cursor-pointer hover:bg-muted/40">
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
                  </div>}

                  <div className="flex flex-col gap-3 border-t pt-4">
                    <p className="text-xs leading-relaxed text-muted-foreground">确认图片、处理模式及输出参数后开始处理；费用按上方显示的积分扣除。</p>
                    <Button
                      type="button"
                      className="w-full sm:w-auto sm:min-w-40 sm:self-end"
                      disabled={nanoFileCount === 0 || isProcessing || isUploading}
                      onClick={(event) => { if (nanoMaskFile && nanoFileCount !== 1) { setProcessingError("使用蒙版编辑时，请一次只上传一张图片。"); setState("error"); return; } processingScrollPositionRef.current = window.scrollY; event.currentTarget.blur(); setState("processing"); }}
                    >
                      {isProcessing || isUploading ? (
                        <>
                          <IconLoader size={17} className="animate-spin" />
                          正在处理...
                        </>
                      ) : (
                        <>
                          <IconSparkles size={17} />
                          确认并开始处理
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {state === "processing" && selectedEngine === "nano" && (
            <div className="relative mx-auto mt-5 flex w-full max-w-xl flex-col items-center overflow-hidden rounded-[2rem] border border-primary/15 bg-gradient-to-b from-card via-card to-primary/[0.04] px-6 py-9 text-center shadow-2xl shadow-primary/10 sm:px-10 sm:py-11">
              <div className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-primary/10 blur-3xl" />
              <div className="relative mb-5 flex size-20 items-center justify-center rounded-[1.75rem] border border-primary/15 bg-background shadow-lg shadow-primary/10">
                <div className="absolute inset-0 rounded-[1.75rem] bg-primary/5 animate-pulse" />
                <IconSparkles className="relative size-9 text-primary" />
                <span className="absolute -right-1 -top-1 size-4 rounded-full border-[3px] border-background bg-emerald-500" />
              </div>
              <p className="relative text-xl font-semibold tracking-tight">AI 正在精细处理图片</p>
              <p className="relative mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
                {nanoElapsedSeconds < 60 ? "正在分析画面并识别主体，请稍候片刻。" : nanoElapsedSeconds < 180 ? "正在进行细节处理，发丝、边缘与纹理都在精细优化中。" : nanoElapsedSeconds < 300 ? "本次处理可能需要更长时间，AI 仍在努力生成，请耐心等待。" : "处理时间较长，我们正在持续确认任务状态，完成后会自动保存结果。"}
              </p>
              <div className="relative mt-7 w-full max-w-sm">
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full w-1/3 rounded-full bg-primary animate-[nano-progress_1.8s_ease-in-out_infinite]" />
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                  <span>{processingState === "uploading" ? "正在上传图片…" : "正在连接并等待 AI 返回结果…"}</span>
                  <span className="tabular-nums">{Math.floor(nanoElapsedSeconds / 60).toString().padStart(2, "0")}:{(nanoElapsedSeconds % 60).toString().padStart(2, "0")}</span>
                </div>
              </div>
              <div className="relative mt-7 flex w-full max-w-sm items-start gap-3 rounded-2xl border border-emerald-500/15 bg-emerald-500/[0.06] px-4 py-3 text-left">
                <IconShieldCheck className="mt-0.5 size-5 shrink-0 text-emerald-600" />
                <p className="text-xs leading-5 text-muted-foreground">请保持页面开启，无需重复提交。若处理时间较长，系统会继续查询原任务，完成后自动保存到历史记录。</p>
              </div>
            </div>
          )}
          {state === "processing" && selectedEngine !== "nano" && (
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
                {processedImages.map(({ src, originalSrc, originalName, expiresAt, label }) => (
                  <ProcessedImageCard
                    key={src}
                    src={src}
                    originalSrc={originalSrc}
                    originalName={originalName}
                    expiresAt={expiresAt}
                    label={label}
                  />
                ))}
              </div>
            </div>
          )}

          {state === "error" && null}
        </section>

        <section className="mt-12 flex w-full max-w-6xl flex-col items-center border-t border-sky-100/80 py-7 sm:mt-14 sm:py-9 dark:border-white/10">
          <div className="mb-4 flex w-full items-center justify-between gap-4">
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
            <div className="flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-card/40 p-8 text-center text-muted-foreground">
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
        </div>
        )}
        </div>
      </main>
      {showNanoTimeout && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby="nano-timeout-title">
          <div className="w-full max-w-sm rounded-2xl border bg-background p-6 text-center shadow-2xl">
            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-amber-500/10 text-amber-600">
              <IconAlertOctagon size={26} />
            </div>
            <h2 id="nano-timeout-title" className="text-lg font-semibold">图片处理超时</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">本次处理等待时间较长，暂时没有收到处理结果。任务可能仍在后台处理中，请先到处理历史中查看结果，不要立即重复提交，以免产生重复扣费。</p>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">如果历史记录中没有结果，但积分已扣除，请联系管理员核查。</p>
            <div className="mt-5">
              <Button className="h-10 min-h-10 w-full px-4 py-2" onClick={() => setShowNanoTimeout(false)}>知道了</Button>
            </div>
          </div>
        </div>
      )}
      {showInsufficientPoints && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby="insufficient-points-title">
          <div className="w-full max-w-sm rounded-2xl border bg-background p-6 text-center shadow-2xl">
            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-amber-500/10 text-amber-600">
              <IconAlertOctagon size={26} />
            </div>
            <h2 id="insufficient-points-title" className="text-lg font-semibold">积分不足</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">当前积分不足以完成本次图片处理，请充值积分后再试。</p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <Button variant="outline" className="h-10 min-h-10 flex-1 px-4 py-2" onClick={() => setShowInsufficientPoints(false)}>知道了</Button>
              <Button className="h-10 min-h-10 flex-1 px-4 py-2" onClick={() => router.push("/recharge")}>去充值</Button>
            </div>
          </div>
        </div>
      )}

      <Footer showFriendLinks={false} alwaysShow showOnMobile />
    </>
  );
}
