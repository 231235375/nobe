"use client";

import axios from "axios";
import Link from "next/link";
import dynamic from "next/dynamic";
import { showErrorDialog } from "@/components/GlobalErrorDialog";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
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
import AnnouncementHistoryButton from "@/components/AnnouncementHistoryButton";
import Footer from "@/components/Footer";
const loadImageToVideoTool = () => import("@/app/workspace/_components/ImageToVideoTool");
const ImageToVideoTool = dynamic(() => loadImageToVideoTool(), {
  loading: () => <div className="mx-auto min-h-[420px] w-full max-w-[1440px] animate-pulse px-4 py-6"><div className="h-8 w-48 rounded-lg bg-slate-200/70 dark:bg-white/10"/><div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1fr)_390px]"><div className="h-[360px] rounded-3xl bg-slate-200/70 dark:bg-white/10"/><div className="h-[360px] rounded-3xl bg-slate-200/70 dark:bg-white/10"/></div></div>,
});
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
  IconChevronRight,
  IconVideo,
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
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeTool = searchParams.get("tool");
  const { t, language } = useLanguage();
  const tr = (zh: string, en: string, ja: string, ko: string, fr: string, de: string) => ({ zh, en, ja, ko, fr, de })[language];
  const [state, setState] = useState<State>("idle");
  const [activeWorkspaceView, setActiveWorkspaceView] = useState(false);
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
  const [videoApiEnabled, setVideoApiEnabled] = useState(false);
  const [videoPointsPerSecond, setVideoPointsPerSecond] = useState(1);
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
  const [nanoHybridCleanupEnabled, setNanoHybridCleanupEnabled] = useState(false);
  const [nanoHybridCleanupPointsCost, setNanoHybridCleanupPointsCost] = useState(1);
  const [nanoHybridCleanupRequested, setNanoHybridCleanupRequested] = useState(false);
  const [nanoHybridCleanupLevel, setNanoHybridCleanupLevel] = useState<"standard" | "detailed">("standard");
  const [nanoHybridCleanupPrompt, setNanoHybridCleanupPrompt] = useState("");
  const [nanoLayerSelection, setNanoLayerSelection] = useState<"auto" | "manual">("auto");
  const [nanoNumLayers, setNanoNumLayers] = useState<"3" | "4" | "5" | "6">("3");
  const [nanoLayerPrompts, setNanoLayerPrompts] = useState(["背景", "主体人物或产品", "文字与标志", "装饰元素", "前景物件", "其他细节"]);
  const [nanoMaskFile, setNanoMaskFile] = useState<File | null>(null);
  const [nanoCustomPrompt, setNanoCustomPrompt] = useState("");
  const [isNanoPromptFocused, setIsNanoPromptFocused] = useState(false);
  const [nanoFileCount, setNanoFileCount] = useState(0);
  const [preserveDetails, setPreserveDetails] = useState(["hair", "transparent", "texture", "text", "holes"]);

  const { data: session, isPending } = authClient.useSession();

  // Warm the video tool chunk shortly after the workspace appears so switching tools feels immediate.
  useEffect(() => {
    const timer = window.setTimeout(() => { void loadImageToVideoTool(); }, 250);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    setActiveWorkspaceView(window.location.pathname === "/workspace/cutout" || new URLSearchParams(window.location.search).get("view") === "cutout" || new URLSearchParams(window.location.search).get("tool") === "cutout");
  }, [pathname, searchParams]);

  useEffect(() => {
    let active = true;
    const isVideoPage = activeTool === "video" || window.location.pathname === "/workspace/video";
    const isCutoutPage = activeTool === "cutout" || window.location.pathname === "/workspace/cutout" || new URLSearchParams(window.location.search).get("view") === "cutout";
    const pageTitle = isVideoPage
      ? tr("图生视频","Image to video","画像から動画","이미지에서 동영상","Image en vidéo","Bild zu Video")
      : isCutoutPage
        ? tr("智能抠图","Smart cutout","スマート切り抜き","스마트 배경 제거","Détourage intelligent","Intelligente Freistellung")
        : tr("工作台","Workspace","ワークスペース","작업 공간","Espace de travail","Arbeitsbereich");
    fetch(`/api/site-settings?lang=${language}`, { cache: "no-store" })
      .then((response) => response.ok ? response.json() : { siteName: "Nobe" })
      .then((settings: { siteName?: string }) => {
        if (active) document.title = `${pageTitle} - ${settings.siteName?.trim() || "Nobe"}`;
      })
      .catch(() => {
        if (active) document.title = `${pageTitle} - Nobe`;
      });
    return () => { active = false; };
  }, [language, activeTool]);

  const fetchPoints = async () => {
    try {
      const res = await axios.get(`/api/account/points?lang=${language}`);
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
      setVideoApiEnabled(res.data.videoApiEnabled === true);
      setVideoPointsPerSecond(Math.max(0, Number(res.data.videoPointsPerSecond ?? 1)));
      setSelectedEngine((current) => current === "bria" && !briaEnabled && nanoEnabled ? "nano" : current === "nano" && !nanoEnabled && briaEnabled ? "bria" : current);
      setBriaDisplayName(typeof res.data.briaDisplayName === "string" ? res.data.briaDisplayName : "Bria RMBG 3.0");
      setBriaDescription(typeof res.data.briaDescription === "string" ? res.data.briaDescription : "快速一键智能抠图，精准识别主体并保留边缘细节。");
      setNanoDisplayName(typeof res.data.nanoDisplayName === "string" ? res.data.nanoDisplayName : "Nano Banana 3");
      setNanoDescription(typeof res.data.nanoDescription === "string" ? res.data.nanoDescription : "AI 精细抠图，支持自定义描述词与透明背景。");
      setNanoProvider(res.data.nanoProvider === "bananaapi" ? "bananaapi" : "grsai");
      setNanoHybridCleanupEnabled(res.data.nanoHybridCleanupEnabled === true);
      setNanoHybridCleanupPointsCost(Math.max(0, Number(res.data.nanoHybridCleanupPointsCost ?? 1)));
      setNanoHybridCleanupRequested(res.data.nanoHybridCleanupEnabled === true);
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
          form.append("hybridCleanup", nanoHybridCleanupRequested && nanoHybridCleanupEnabled && nanoMode === "background" ? "true" : "false");
          form.append("hybridCleanupLevel", nanoHybridCleanupLevel);
          form.append("hybridCleanupPrompt", nanoHybridCleanupPrompt.trim());
          if (nanoProvider === "bananaapi" && nanoMode === "background" && nanoMaskFile) form.append("mask", nanoMaskFile);
        }
        const endpoint = selectedEngine === "nano" ? "/api/process/nano" : "/api/process";
        const response = await axios.post(endpoint, form, {
          timeout: 590000,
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
            completed.push({ src: layer.url, originalSrc: image.sourceUrl, originalName: image.originalName || file.name, expiresAt, label: layer.label || `${t("history")} ${index + 1}` });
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
  }, [session, language]);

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

  if (isPending) {
    return <main className="min-h-screen animate-pulse bg-[#f4f7fb] p-6 dark:bg-[#071321]"><div className="mx-auto max-w-6xl"><div className="h-12 rounded-xl bg-slate-200/70 dark:bg-white/10"/><div className="mt-8 h-80 rounded-3xl bg-slate-200/70 dark:bg-white/10"/></div></main>;
  }
  if (!session) {
    return null;
  }

  return (
    <>
      <header className="sticky top-0 z-[100] w-full max-w-full border-b border-sky-100/80 bg-white/95 px-4 py-3 shadow-[0_10px_35px_-28px_rgba(25,118,210,.45)] backdrop-blur-2xl dark:border-white/10 dark:bg-[#081827]/95 sm:px-7 md:[&_*]:font-sans" style={{ zIndex: 100 }}>
        <div className="flex justify-center items-center w-full">
          <div className="flex min-w-0 justify-between items-center gap-3 w-full max-w-[1380px]">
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
                <AnnouncementHistoryButton />
                <CheckinRewardButton authenticated />
                <span className="inline-flex items-center rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-sm font-semibold tabular-nums text-slate-700 whitespace-nowrap dark:text-slate-200">{t("points")}: {pointsBalance}</span>
                <Link href="/recharge" className="inline-flex items-center rounded-full border border-primary/20 bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground whitespace-nowrap transition hover:opacity-90">{t("recharge")}</Link>
                {isAdmin && (
                  <Link href="/admin" className="inline-flex items-center rounded-lg border border-[#292929] bg-[#111111] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:border-[#444444] hover:bg-[#242424] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#777777] focus-visible:ring-offset-2">
                    {t("adminTitle")}
                  </Link>
                )}
              </div>
              <AvatarDropdown session={session} />
              <AnnouncementHistoryButton />
              <CheckinRewardButton variant="mobile" authenticated />
              <MobileHeaderMenu authMode="authenticated" surface="app" isAdmin={isAdmin} pointsBalance={pointsBalance} />
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto flex min-h-[calc(100vh-60px)] w-full max-w-[1380px] min-w-0 overflow-hidden bg-[#f4f7fb] text-slate-900 dark:bg-[#071321] dark:text-slate-100">
        <aside className="fixed inset-x-2 bottom-2 z-[110] flex h-[60px] w-auto shrink-0 flex-row items-center justify-around gap-1 rounded-2xl border border-slate-200/80 bg-white/95 px-2 py-1 shadow-[0_-12px_36px_-30px_rgba(15,70,120,.28)] backdrop-blur-xl dark:border-white/10 dark:bg-[#0b1b2b]/95 xl:sticky xl:inset-x-auto xl:bottom-auto xl:top-[84px] xl:z-40 xl:mt-6 xl:h-auto xl:self-stretch xl:w-[224px] xl:rounded-none xl:flex-col xl:items-stretch xl:justify-start xl:border-r xl:border-t-0 xl:px-3 xl:py-5 xl:shadow-[12px_0_36px_-30px_rgba(15,70,120,.28)]">
          <p className="mb-2 hidden px-3 text-[10px] font-bold tracking-[.18em] text-slate-400 xl:block">{t("workspaceLabel")}</p>
          <button type="button" onClick={() => { setActiveWorkspaceView(false); router.replace("/workspace?tool=home"); }} aria-current={!activeWorkspaceView && activeTool !== "video" && activeTool !== "cutout" ? "page" : undefined} className={cn("flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[10px] font-semibold transition xl:mb-1 xl:w-full xl:flex-none xl:flex-row xl:justify-start xl:gap-3 xl:px-2.5 xl:py-3 xl:text-sm", !activeWorkspaceView && activeTool !== "video" && activeTool !== "cutout" ? "bg-sky-100 text-sky-800 shadow-[0_4px_14px_-5px_rgba(2,132,199,.35)] ring-1 ring-inset ring-sky-300/80 dark:bg-sky-400/20 dark:text-sky-200 dark:ring-sky-300/30" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white")}>
            <IconSparkles size={19}/><span className="leading-none xl:text-sm">{t("workspaceTitle")}</span>
          </button>
          <p className="mb-2 mt-5 hidden px-3 text-[10px] font-bold tracking-[.18em] text-slate-400 xl:block">{t("aiTools")}</p>
          {briaApiEnabled && <button type="button" onClick={() => { setSelectedEngine("bria"); setActiveWorkspaceView(true); router.push("/workspace?tool=cutout"); }} aria-current={activeWorkspaceView && selectedEngine === "bria" ? "page" : undefined} className={cn("hidden min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[10px] font-medium transition xl:mb-1 xl:flex xl:w-full xl:flex-none xl:flex-row xl:justify-start xl:gap-3 xl:px-2.5 xl:py-3 xl:text-sm", activeWorkspaceView && selectedEngine === "bria" ? "text-sky-800 xl:bg-sky-100 xl:shadow-[0_4px_14px_-5px_rgba(2,132,199,.35)] xl:ring-1 xl:ring-inset xl:ring-sky-300/80 dark:text-sky-200 xl:dark:bg-sky-400/20 xl:dark:ring-sky-300/30" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white")}>
            <IconCpu size={19}/><span className="leading-none xl:text-sm">{t("smartCutout")}</span>
          </button>}
          {(briaApiEnabled || nanoApiEnabled) && <button type="button" onClick={() => { setSelectedEngine(briaApiEnabled ? "bria" : "nano"); setActiveWorkspaceView(true); router.push("/workspace?tool=cutout"); }} aria-current={activeWorkspaceView ? "page" : undefined} className={cn("flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[10px] font-semibold transition xl:hidden", activeWorkspaceView ? "bg-sky-100 text-sky-800 shadow-[0_4px_14px_-5px_rgba(2,132,199,.35)] ring-1 ring-inset ring-sky-300/80 dark:bg-sky-400/20 dark:text-sky-200 dark:ring-sky-300/30" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white")}><IconCpu size={19}/><span className="leading-none">{tr("智能抠图","Smart cutout","スマート切り抜き","스마트 배경 제거","Détourage intelligent","Intelligente Freistellung")}</span></button>}
          {videoApiEnabled && <Link href="/workspace?tool=video" onMouseEnter={() => { void loadImageToVideoTool(); }} onTouchStart={() => { void loadImageToVideoTool(); }} aria-current={activeTool === "video" ? "page" : undefined} className={cn("flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[10px] font-semibold transition xl:mb-1 xl:w-full xl:flex-none xl:flex-row xl:justify-start xl:gap-3 xl:px-2.5 xl:py-3 xl:text-sm xl:font-medium", activeTool === "video" ? "bg-sky-100 text-sky-800 shadow-[0_4px_14px_-5px_rgba(2,132,199,.35)] xl:ring-1 xl:ring-inset xl:ring-sky-300/80 dark:bg-sky-400/20 dark:text-sky-200 xl:dark:ring-sky-300/30" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white")}>
            <IconVideo size={19}/><span className="leading-none xl:text-sm">{tr("图生视频","Image to video","画像から動画","이미지에서 동영상","Image en vidéo","Bild zu Video")}</span>
          </Link>}
          <div className="flex min-w-0 flex-1 items-center justify-center xl:mt-auto xl:block xl:flex-none xl:border-t xl:border-slate-100 xl:pt-4 xl:dark:border-white/10">
            <button type="button" onClick={() => { setActiveWorkspaceView(true); router.push("/workspace?tool=cutout"); window.setTimeout(() => document.getElementById("workspace-history")?.scrollIntoView({behavior:"smooth",block:"start"}), 80); }} className="flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[10px] font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white xl:w-full xl:flex-row xl:justify-start xl:gap-3 xl:px-2.5 xl:py-3 xl:text-sm">
              <IconHistory size={19}/><span className="leading-none xl:text-sm">{t("history")}</span>
            </button>
          </div>
        </aside>

        <div className="min-w-0 flex-1 overflow-x-hidden pb-24 xl:pb-0">
          {(activeTool === "video" || pathname === "/workspace/video") ? (
            <ImageToVideoTool points={pointsBalance} enabled={videoApiEnabled} pointsPerSecond={videoPointsPerSecond} onPointsRefresh={fetchPoints} />
          ) : !activeWorkspaceView ? (
            <div className="mx-auto min-h-[calc(100vh-68px)] w-full max-w-[1440px] px-4 py-6 sm:px-7 sm:py-9 xl:px-10">
              <div className="relative overflow-hidden rounded-[28px] bg-[#0b2340] px-5 py-8 text-white shadow-[0_24px_70px_-38px_rgba(12,74,130,.6)] sm:px-9 sm:py-10">
                <div className="pointer-events-none absolute -right-20 -top-28 size-80 rounded-full border-[42px] border-sky-300/10"/>
                <div className="pointer-events-none absolute -bottom-28 right-1/3 size-64 rounded-full bg-blue-500/20 blur-3xl"/>
                <div className="relative flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
                  <div className="max-w-2xl">
                    <span className="inline-flex items-center gap-2 rounded-full border border-sky-200/20 bg-sky-200/10 px-3 py-1.5 text-[10px] font-bold tracking-[.2em] text-sky-100"><IconSparkles size={13}/> {tr("NOBE 创作工作室","NOBE CREATIVE STUDIO","NOBEクリエイティブスタジオ","NOBE 크리에이티브 스튜디오","STUDIO CRÉATIF NOBE","NOBE KREATIVSTUDIO")}</span>
                    <h1 className="mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">{t("welcomeHeadline")}</h1>
                    <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">{workspaceIntroText}</p>
                    <button type="button" onClick={() => { setSelectedEngine(briaApiEnabled ? "bria" : "nano"); setActiveWorkspaceView(true); router.push("/workspace?tool=cutout"); }} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-900 shadow-lg transition hover:-translate-y-0.5 hover:bg-sky-50"><IconPhoto size={17}/> {t("startCreating")} <IconChevronRight size={16}/></button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 lg:min-w-[310px]">
                    <div className="rounded-2xl border border-white/10 bg-white/[.08] p-4 backdrop-blur"><p className="text-xs text-slate-300">{t("availablePoints")}</p><p className="mt-2 text-3xl font-semibold tabular-nums">{pointsBalance.toLocaleString()}</p><Link href="/recharge" className="mt-3 inline-flex rounded-lg bg-sky-400/15 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-400/25">{t("topUpPoints")}</Link></div>
                    <div className="rounded-2xl border border-white/10 bg-white/[.08] p-4 backdrop-blur"><p className="text-xs text-slate-300">{t("pastWorks")}</p><p className="mt-2 text-3xl font-semibold tabular-nums">{history.length}</p><p className="mt-3 text-xs text-slate-400">{t("savedHistory")}</p></div>
                  </div>
                </div>
              </div>
              <div className="mt-9 flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-bold tracking-[.2em] text-sky-600 dark:text-sky-300">{tr("选择工作流程","CHOOSE YOUR WORKFLOW","ワークフローを選択","워크플로 선택","CHOISIR UN FLUX DE TRAVAIL","WORKFLOW AUSWÄHLEN")}</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">{tr("选择创作工具","Choose a creative tool","制作ツールを選択","제작 도구 선택","Choisissez un outil créatif","Kreativwerkzeug auswählen")}</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{tr("根据图片需求选择合适的 AI 引擎。","Choose the AI engine that best fits your image.","画像に合ったAIエンジンを選択してください。","이미지에 적합한 AI 엔진을 선택하세요.","Choisissez le moteur IA adapté à votre image.","Wählen Sie die passende KI-Engine für Ihr Bild.")}</p></div><span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-500 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">{tr("安全 · 高效 · 高清输出","Secure · Fast · High resolution","安全 · 高速 · 高解像度","안전 · 빠른 처리 · 고해상도","Sécurisé · Rapide · Haute résolution","Sicher · Schnell · Hohe Auflösung")}</span></div>
              <div className="mt-5 grid gap-4 lg:grid-cols-2">
                {briaApiEnabled && <button type="button" onClick={() => { setSelectedEngine("bria"); setActiveWorkspaceView(true); router.push("/workspace?tool=cutout"); }} className="group rounded-[24px] border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:border-sky-300 hover:shadow-xl hover:shadow-sky-900/5 dark:border-white/10 dark:bg-[#102235] sm:p-8">
                  <div className="flex items-center justify-between"><span className="grid size-12 place-items-center rounded-2xl bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300"><IconCpu size={24}/></span><span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">{tr("已启用","Enabled","有効","사용 중","Activé","Aktiviert")}</span></div>
                  <h3 className="mt-6 text-xl font-semibold">{briaDisplayName}</h3><p className="mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">{briaDescription}</p>
                  <div className="mt-7 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-white/10"><span className="text-sm font-semibold text-sky-700 dark:text-sky-300">{briaPointsCost} {tr("积分 / 次","points / image","ポイント / 枚","포인트 / 장","points / image","Punkte / Bild")}</span><span className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white">{tr("进入工作区","Open workspace","ワークスペースを開く","작업 공간 열기","Ouvrir l’espace de travail","Arbeitsbereich öffnen")} <IconChevronRight size={16}/></span></div>
                </button>}
                {nanoApiEnabled && <button type="button" onClick={() => { setSelectedEngine("nano"); setActiveWorkspaceView(true); router.push("/workspace?tool=cutout"); }} className="group rounded-[24px] border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:border-violet-300 hover:shadow-xl hover:shadow-violet-900/5 dark:border-white/10 dark:bg-[#102235] sm:p-8">
                  <div className="flex items-center justify-between"><span className="grid size-12 place-items-center rounded-2xl bg-violet-50 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300"><IconSparkles size={24}/></span><span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">{tr("已启用","Enabled","有効","사용 중","Activé","Aktiviert")}</span></div>
                  <h3 className="mt-6 text-xl font-semibold">{nanoDisplayName}</h3><p className="mt-2 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">{nanoDescription}</p>{nanoHybridCleanupEnabled && nanoProvider === "grsai" && <p className="mt-2 inline-flex items-center rounded-lg bg-violet-50 px-3 py-1.5 text-xs font-medium text-violet-700 dark:bg-violet-400/10 dark:text-violet-200">{tr("自动 GPT Image 智能精修 · 额外","Automatic GPT Image cleanup · +","GPT Image自動精修 · 追加","GPT Image 자동 정밀 보정 · 추가","Retouche GPT Image automatique · +","Automatische GPT Image-Verfeinerung · +")} {nanoHybridCleanupPointsCost} {tr("积分 / 张","points / image","ポイント / 枚","포인트 / 장","points / image","Punkte / Bild")}</p>}
                  <div className="mt-7 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-white/10"><span className="text-sm font-semibold text-violet-700 dark:text-violet-300">{tr("智能抠图 · 图层拆分","Smart cutout · Layer separation","スマート切り抜き · レイヤー分離","스마트 배경 제거 · 레이어 분리","Détourage intelligent · Séparation des calques","Intelligente Freistellung · Ebenentrennung")}</span><span className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white">{tr("进入工作区","Open workspace","ワークスペースを開く","작업 공간 열기","Ouvrir l’espace de travail","Arbeitsbereich öffnen")} <IconChevronRight size={16}/></span></div>
                </button>}
                {!briaApiEnabled && !nanoApiEnabled && <div className="col-span-full rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-white/10">{tr("当前暂无开放的图像处理工具。","No image tools are currently available.","現在利用できる画像処理ツールはありません。","현재 사용할 수 있는 이미지 도구가 없습니다.","Aucun outil de traitement d’image n’est disponible actuellement.","Derzeit sind keine Bildwerkzeuge verfügbar.")}</div>}
              </div>
              <div className="mt-6 grid gap-3 md:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#102235]"><span className="text-xs font-bold text-sky-600">01 / UPLOAD</span><h3 className="mt-2 font-semibold">{tr("添加图片","Add image","画像を追加","이미지 추가","Ajouter une image","Bild hinzufügen")}</h3><p className="mt-1 text-sm leading-5 text-slate-500 dark:text-slate-400">{tr("上传 JPG、PNG 或 WebP 图片，快速开始处理。","Upload a JPG, PNG, or WebP image to get started.","JPG、PNG、WebP画像をアップロードして開始します。","JPG, PNG 또는 WebP 이미지를 업로드해 시작하세요.","Importez une image JPG, PNG ou WebP pour commencer.","Laden Sie ein JPG-, PNG- oder WebP-Bild hoch, um zu beginnen.")}</p></div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#102235]"><span className="text-xs font-bold text-sky-600">02 / CREATE</span><h3 className="mt-2 font-semibold">{tr("AI 精细处理","AI processing","AIによる高精度処理","AI 정밀 처리","Traitement IA précis","Präzise KI-Verarbeitung")}</h3><p className="mt-1 text-sm leading-5 text-slate-500 dark:text-slate-400">{tr("按需选择智能抠图、蒙版编辑或图层拆分。","Choose smart cutout, mask editing, or layer separation.","スマート切り抜き、マスク編集、レイヤー分離を選択できます。","스마트 배경 제거, 마스크 편집 또는 레이어 분리를 선택하세요.","Choisissez le détourage, l’édition par masque ou la séparation des calques.","Wählen Sie Freistellung, Maskenbearbeitung oder Ebenentrennung.")}</p></div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#102235]"><span className="text-xs font-bold text-sky-600">03 / EXPORT</span><h3 className="mt-2 font-semibold">{tr("下载与管理","Download & manage","ダウンロードと管理","다운로드 및 관리","Télécharger et gérer","Herunterladen und verwalten")}</h3><p className="mt-1 text-sm leading-5 text-slate-500 dark:text-slate-400">{tr("下载高清结果，或在历史记录中继续管理。","Download high-resolution results or manage them in your history.","高解像度の結果をダウンロードし、履歴から管理できます。","고해상도 결과를 다운로드하거나 기록에서 관리하세요.","Téléchargez les résultats haute résolution ou gérez-les dans l’historique.","Laden Sie hochauflösende Ergebnisse herunter oder verwalten Sie sie im Verlauf.")}</p></div>
              </div>
            </div>
          ) : (
            <div className="mx-auto min-h-[calc(100vh-68px)] w-full max-w-[1600px] px-3 py-4 sm:px-5 sm:py-6 xl:px-8">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-white/10">
                <div><h1 className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl">{selectedEngine === "bria" ? tr("智能抠图工作区","Smart cutout workspace","スマート切り抜きワークスペース","스마트 배경 제거 작업 공간","Espace de détourage intelligent","Arbeitsbereich für intelligente Freistellung") : tr("Nano Banana 创作工作区","Nano Banana workspace","Nano Bananaワークスペース","Nano Banana 작업 공간","Espace de travail Nano Banana","Nano-Banana-Arbeitsbereich")}</h1><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{tr("上传图片，在画布中预览，并在设置面板中调整处理参数。","Upload an image, preview it on the canvas, and adjust processing settings in the side panel.","画像をアップロードしてキャンバスでプレビューし、設定パネルで処理内容を調整します。","이미지를 업로드하고 캔버스에서 미리 본 다음 설정 패널에서 처리 옵션을 조정하세요.","Importez une image, prévisualisez-la sur la zone de travail et ajustez les paramètres dans le panneau latéral.","Laden Sie ein Bild hoch, sehen Sie es auf der Arbeitsfläche an und passen Sie die Verarbeitung im Seitenbereich an.")}</p></div>
                <div className="flex items-center gap-2"><div className="inline-flex h-8 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 dark:border-white/10 dark:bg-white/5"><span className="text-[10px] leading-none text-slate-400">{tr("可用积分","Available points","利用可能なポイント","사용 가능한 포인트","Points disponibles","Verfügbare Punkte")}</span><span className="text-sm font-bold leading-none tabular-nums">{pointsBalance}</span></div><Link href="/recharge" className="inline-flex h-8 items-center rounded-xl bg-slate-900 px-3 text-xs font-semibold leading-none text-white transition hover:bg-slate-700 dark:bg-sky-600 dark:hover:bg-sky-500">{tr("充值","Top up","チャージ","충전","Recharger","Aufladen")}</Link></div>
              </div>

              <div className="mb-4 flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 dark:border-white/10 dark:bg-[#0d2032]">
                {briaApiEnabled && <button type="button" onClick={() => setSelectedEngine("bria")} className={cn("flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition", selectedEngine === "bria" ? "bg-sky-600 text-white shadow-md shadow-sky-600/15" : "text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-white/5")}><IconCpu size={17}/> {briaDisplayName}</button>}
                {nanoApiEnabled && <button type="button" onClick={() => setSelectedEngine("nano")} className={cn("flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition", selectedEngine === "nano" ? "bg-violet-600 text-white shadow-md shadow-violet-600/15" : "text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-white/5")}><IconSparkles size={17}/> {nanoDisplayName}</button>}
              </div>

              <div className={cn("grid min-w-0 items-start gap-4", selectedEngine === "bria" ? "grid-cols-1" : "2xl:grid-cols-[minmax(0,1fr)_390px]")}>
                <section className="min-w-0 space-y-4">
                  {selectedEngine === "bria" && (
                    <div className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0d2032]">
                    <div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300"><IconCpu size={20}/></span><div><h2 className="text-sm font-semibold">{briaDisplayName}</h2><p className="text-xs text-slate-400">{tr("智能背景移除","AI background removal","AI背景除去","AI 배경 제거","Suppression d’arrière-plan IA","KI-Hintergrundentfernung")}</p></div></div>
                    <p className="mt-4 text-sm leading-6 text-slate-500 dark:text-slate-400">{briaDescription}</p>
                    <div className="mt-5 rounded-xl bg-sky-50 p-4 dark:bg-sky-400/5"><p className="text-xs text-sky-700 dark:text-sky-300">{tr("本次处理费用","Processing cost","今回の処理料金","이번 처리 비용","Coût du traitement","Verarbeitungskosten")}</p><p className="mt-1 text-2xl font-bold text-sky-800 dark:text-sky-200">{briaPointsCost}<span className="ml-1 text-xs font-medium">{tr("积分 / 张","points / image","ポイント / 枚","포인트 / 장","points / image","Punkte / Bild")}</span></p></div>
                    <div className="mt-4 space-y-2 text-xs text-slate-500 dark:text-slate-400"><p className="flex items-center gap-2"><IconShieldCheck size={15} className="text-emerald-500"/>{tr("自动识别主体与复杂边缘","Automatically detect subjects and complex edges","被写体と複雑な輪郭を自動認識","피사체와 복잡한 가장자리 자동 인식","Détection automatique du sujet et des contours complexes","Motive und komplexe Kanten automatisch erkennen")}</p><p className="flex items-center gap-2"><IconShieldCheck size={15} className="text-emerald-500"/>{tr("保留发丝、透明材质与细节","Preserve hair, transparent materials, and details","髪の毛、透明素材、細部を保持","머리카락, 투명 소재 및 세부 묘사 보존","Préserve les cheveux, les matières transparentes et les détails","Haare, transparente Materialien und Details erhalten")}</p><p className="flex items-center gap-2"><IconShieldCheck size={15} className="text-emerald-500"/>{tr("支持多张图片批量处理","Batch process multiple images","複数画像の一括処理に対応","여러 이미지 일괄 처리 지원","Traitement par lot de plusieurs images","Stapelverarbeitung mehrerer Bilder")}</p></div>
                    <p className="mt-5 rounded-xl border border-dashed border-slate-200 p-3 text-xs leading-5 text-slate-400 dark:border-white/10">{workspaceUploadHint}</p>
                    </div>
                    
                  )}
                  <div className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-[#0d2032]">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-white/10 sm:px-5"><div><h2 className="text-sm font-semibold">{tr("画布 / 图片预览","Canvas / image preview","キャンバス / 画像プレビュー","캔버스 / 이미지 미리보기","Zone de travail / aperçu","Arbeitsfläche / Bildvorschau")}</h2><p className="mt-0.5 text-[11px] text-slate-400">{tr("在这里添加图片并查看处理素材","Add images here and preview your materials","ここに画像を追加して素材をプレビュー","여기에 이미지를 추가하고 미리보기","Ajoutez des images ici et prévisualisez vos éléments","Fügen Sie hier Bilder hinzu und sehen Sie Ihre Materialien in der Vorschau an")}</p></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-500 dark:bg-white/5 dark:text-slate-400">CANVAS</span></div>
                    <div className="min-h-[300px] bg-[radial-gradient(circle_at_1px_1px,rgba(148,163,184,.18)_1px,transparent_0)] [background-size:18px_18px] p-3 sm:min-h-[430px] sm:p-5">
                      {(state === "idle" || (selectedEngine === "nano" && (state === "processing" || state === "done" || state === "error"))) && (
                        selectedEngine === "bria" ? (
                          <FileSelector filesListRef={filesListRef} setState={setState} dropAreaClassName="min-h-[360px] sm:min-h-[390px]" className="mx-auto w-full max-w-3xl rounded-2xl border border-dashed border-sky-300/70 bg-white/90 p-3 dark:border-sky-400/20 dark:bg-[#102235]/90 sm:p-5"/>
                        ) : (
                          <FileSelector filesListRef={filesListRef} setState={setState} showContinue={false} onFilesChange={setNanoFileCount} singleImageMode dropAreaClassName="min-h-[360px] sm:min-h-[390px]" className="mx-auto w-full max-w-4xl rounded-2xl border border-dashed border-violet-300/70 bg-white/90 p-3 dark:border-violet-400/20 dark:bg-[#102235]/90 sm:p-5"/>
                        )
                      )}
                      {state === "processing" && selectedEngine === "nano" && <div className="mx-auto flex min-h-[280px] max-w-xl flex-col items-center justify-center rounded-2xl border border-violet-200 bg-white/90 p-7 text-center dark:border-violet-400/20 dark:bg-[#102235]/90"><div className="mb-5 grid size-16 place-items-center rounded-2xl bg-violet-50 text-violet-600 dark:bg-violet-400/10 dark:text-violet-300"><IconSparkles size={30}/></div><h3 className="text-lg font-semibold">{tr("AI 正在精细处理图片","AI is carefully processing your image","AIが画像を丁寧に処理しています","AI가 이미지를 정밀하게 처리하고 있습니다","L’IA traite votre image avec précision","Die KI verarbeitet Ihr Bild sorgfältig")}</h3><p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{nanoElapsedSeconds < 60 ? tr("正在分析画面并识别主体，请稍候。","Analyzing the image and detecting the subject…","画像を分析して被写体を認識しています…","이미지를 분석하고 피사체를 인식하고 있습니다…","Analyse de l’image et détection du sujet…","Bild wird analysiert und das Motiv erkannt…") : nanoElapsedSeconds < 180 ? tr("正在进行细节处理，发丝、边缘与纹理都在精细优化中。","Refining details, including hair, edges, and textures…","髪の毛、輪郭、質感などの細部を調整しています…","머리카락, 가장자리, 질감 등 세부 사항을 다듬고 있습니다…","Affinage des détails : cheveux, contours et textures…","Details wie Haare, Kanten und Texturen werden verfeinert…") : tr("任务仍在处理中，完成后会自动保存结果。","The task is still running. The result will be saved automatically when complete.","タスクは処理中です。完了すると結果が自動保存されます。","작업이 계속 진행 중입니다. 완료되면 결과가 자동 저장됩니다.","Le traitement est toujours en cours. Le résultat sera enregistré automatiquement.","Der Vorgang läuft noch. Das Ergebnis wird nach Abschluss automatisch gespeichert.")}</p><div className="mt-6 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-slate-100 dark:bg-white/10"><div className="h-full w-1/3 animate-[nano-progress_1.8s_ease-in-out_infinite] rounded-full bg-violet-500"/></div><p className="mt-3 text-xs tabular-nums text-slate-400">{Math.floor(nanoElapsedSeconds/60).toString().padStart(2,"0")}:{(nanoElapsedSeconds%60).toString().padStart(2,"0")}</p><p className="mt-5 max-w-sm text-xs leading-5 text-slate-400">{tr("请勿重复提交。系统会继续查询当前任务，完成后自动保存。","Please do not submit again. We will keep checking this task and save the result automatically.","再送信しないでください。タスクの状態を確認し続け、完了後に自動保存します。","중복 제출하지 마세요. 작업 상태를 계속 확인하고 완료되면 자동 저장합니다.","Ne soumettez pas une nouvelle fois. Nous suivrons cette tâche et enregistrerons le résultat automatiquement.","Bitte senden Sie den Auftrag nicht erneut. Wir prüfen den Status weiter und speichern das Ergebnis automatisch.")}</p></div>}
                      {state === "processing" && selectedEngine !== "nano" && <div className="mx-auto flex min-h-[280px] max-w-xl flex-col items-center justify-center rounded-2xl border border-sky-200 bg-white/90 p-7 text-center dark:border-sky-400/20 dark:bg-[#102235]/90">{processingState === "uploading" ? <IconCloudUpload className="size-10 animate-bounce text-sky-600"/> : <IconLoader className="size-10 animate-spin text-sky-600"/>}<p className="mt-4 text-lg font-semibold">{processingState === "uploading" ? (totalUploadCount > 1 ? `${t("uploading")} (${currentUploadIndex} / ${totalUploadCount})... ${uploadProgress}%` : `${t("uploading")}... ${uploadProgress}%`) : processingState === "queued" ? t("queued") : t("removing")}</p><p className="mt-2 text-xs text-slate-400">{tr("正在处理，请稍候…","Processing, please wait…","処理中です。お待ちください…","처리 중입니다. 잠시 기다려 주세요…","Traitement en cours, veuillez patienter…","Verarbeitung läuft, bitte warten…")}</p></div>}
                      {state === "done" && <div className="space-y-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">{t("done")}</p><p className="mt-1 text-xs text-slate-400">{tr("处理结果已保存，可下载或继续编辑。","Your results are saved. You can download or continue editing.","結果を保存しました。ダウンロードまたは編集を続けられます。","결과가 저장되었습니다. 다운로드하거나 계속 편집할 수 있습니다.","Vos résultats sont enregistrés. Vous pouvez les télécharger ou poursuivre l’édition.","Ihre Ergebnisse wurden gespeichert. Sie können sie herunterladen oder weiter bearbeiten.")}</p></div><Button variant="secondary" onClick={() => { setProcessedImages([]); setProcessingError(""); setProcessingState(null); setState("idle"); }}><IconPlus size={16}/>{t("newImages")}</Button></div><div className={cn("grid w-full justify-center justify-items-center gap-4",processedImages.length===1?"grid-cols-1":processedImages.length===2?"grid-cols-1 sm:grid-cols-2":"grid-cols-1 sm:grid-cols-2 xl:grid-cols-3")}>{processedImages.map(({src,originalSrc,originalName,expiresAt,label})=><ProcessedImageCard key={src} src={src} originalSrc={originalSrc} originalName={originalName} expiresAt={expiresAt} label={label}/>)}</div></div>}
                    </div>
                  </div>
                  {state === "error" && <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-400/20 dark:bg-rose-400/5 dark:text-rose-300">{tr("处理未完成，请根据弹窗提示检查后重试。","Processing did not finish. Follow the dialog and try again.","処理が完了しませんでした。ダイアログの案内に従って再試行してください。","처리가 완료되지 않았습니다. 안내 창을 확인한 후 다시 시도하세요.","Le traitement n’a pas abouti. Suivez les instructions de la fenêtre et réessayez.","Die Verarbeitung wurde nicht abgeschlossen. Folgen Sie dem Dialog und versuchen Sie es erneut.")}</div>}
                </section>

                {selectedEngine === "nano" && <aside className="min-w-0 space-y-4 2xl:sticky 2xl:top-24">
                    <div className="space-y-4 rounded-[24px] border border-slate-200 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#0d2032] sm:p-5">
                      <div className="flex items-center justify-between"><div className="flex items-center gap-2"><span className="grid size-9 place-items-center rounded-xl bg-violet-50 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300"><IconSparkles size={19}/></span><div><h2 className="text-sm font-semibold">{tr("处理设置","Processing settings","処理設定","처리 설정","Paramètres de traitement","Verarbeitungseinstellungen")}</h2><p className="text-[11px] text-slate-400">Nano Banana 3</p></div></div></div>
                      <div className="space-y-2"><label className="text-xs font-semibold text-slate-500">{tr("处理模式","Processing mode","処理モード","처리 모드","Mode de traitement","Verarbeitungsmodus")}</label><div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => setNanoMode("background")} aria-pressed={nanoMode==="background"} className={cn("rounded-xl border p-3 text-left transition",nanoMode==="background"?"border-violet-400 bg-violet-50 dark:bg-violet-400/10":"border-slate-200 hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5")}><span className="block text-sm font-semibold">{tr("智能抠图","Smart cutout","スマート切り抜き","스마트 배경 제거","Détourage intelligent","Intelligente Freistellung")}</span><span className="mt-1 block text-[10px] leading-4 text-slate-400">{tr("移除背景，保留主体","Remove background, keep subject","背景を削除して被写体を保持","배경을 제거하고 피사체 유지","Supprimer l’arrière-plan et conserver le sujet","Hintergrund entfernen, Motiv behalten")}</span></button><button type="button" onClick={() => setNanoMode("layers")} aria-pressed={nanoMode==="layers"} className={cn("rounded-xl border p-3 text-left transition",nanoMode==="layers"?"border-violet-400 bg-violet-50 dark:bg-violet-400/10":"border-slate-200 hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5")}><span className="block text-sm font-semibold">{tr("图层拆分","Layer separation","レイヤー分離","레이어 분리","Séparation des calques","Ebenentrennung")}</span><span className="mt-1 block text-[10px] leading-4 text-slate-400">{tr("独立元素输出透明图层","Export separate elements as transparent layers","要素ごとに透明レイヤーとして出力","개별 요소를 투명 레이어로 출력","Exporter les éléments séparément en calques transparents","Einzelelemente als transparente Ebenen exportieren")}</span></button></div></div>
                      {nanoMode === "layers" && <div className="space-y-3 rounded-xl bg-slate-50 p-3 dark:bg-white/[.03]"><p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{nanoLayerSelection === "auto" ? tr("一键智能拆分图层，某些图片可能拆分得不够精细。","Automatically split the image into layers. Some images may not be separated precisely enough.","ワンクリックでレイヤーを自動分割します。画像によっては分割が粗くなる場合があります。","한 번의 클릭으로 레이어를 자동 분리합니다. 이미지에 따라 분리가 충분히 정밀하지 않을 수 있습니다.","Séparez automatiquement l’image en calques. La précision peut varier selon l’image.","Teilt das Bild automatisch in Ebenen auf. Bei manchen Bildern ist die Trennung möglicherweise nicht präzise genug.") : tr("手动描述需要拆分的图层，最高支持一张图片拆分 6 层。","Describe the layers to separate manually. Up to 6 layers per image are supported.","分割したいレイヤーを手動で指定します。1枚につき最大6レイヤーに対応します。","분리할 레이어를 직접 설명하세요. 이미지당 최대 6개 레이어를 지원합니다.","Décrivez manuellement les calques à séparer. Jusqu’à 6 calques par image.","Beschreiben Sie die zu trennenden Ebenen manuell. Bis zu 6 Ebenen pro Bild werden unterstützt.")}</p>{nanoProvider === "bananaapi" ? <><div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => setNanoLayerSelection("auto")} className={cn("rounded-lg border px-2 py-2 text-xs font-medium",nanoLayerSelection==="auto"?"border-violet-400 bg-violet-50 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300":"border-slate-200 bg-white dark:border-white/10 dark:bg-white/5")}>{tr("智能模式","Smart mode","スマートモード","스마트 모드","Mode intelligent","Intelligenter Modus")}</button><button type="button" onClick={() => setNanoLayerSelection("manual")} className={cn("rounded-lg border px-2 py-2 text-xs font-medium",nanoLayerSelection==="manual"?"border-violet-400 bg-violet-50 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300":"border-slate-200 bg-white dark:border-white/10 dark:bg-white/5")}>{tr("手动指定图层","Specify layers manually","レイヤーを手動指定","레이어 수동 지정","Définir les calques manuellement","Ebenen manuell festlegen")}</button></div>{nanoLayerSelection==="manual" && <><label className="block text-xs font-medium">{tr("返回图层数量","Number of output layers","出力レイヤー数","출력 레이어 수","Nombre de calques en sortie","Anzahl der Ausgabebenen")}<select value={nanoNumLayers} onChange={e=>setNanoNumLayers(e.target.value as "3"|"4"|"5"|"6")} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-[#102235]">{([3,4,5,6] as const).map(count=><option key={count} value={String(count)}>{count} {tr("层","layers","レイヤー","개 레이어","calques","Ebenen")}</option>)}</select></label>{nanoLayerPrompts.slice(0,Number(nanoNumLayers)).map((prompt,index)=><label key={index} className="block text-xs font-medium">{tr("第 {index+1} 层描述", "Layer {index+1} description", "レイヤー{index+1}の説明", "{index+1} 레이어 설명", "Description du calque {index+1}", "Beschreibung für Ebene {index+1}").replace("{index+1}",String(index+1))}<input value={prompt} maxLength={500} onChange={e=>setNanoLayerPrompts(current=>current.map((item,i)=>i===index?e.target.value:item))} placeholder={index===0?tr("背景层","Background layer","背景レイヤー","배경 레이어","Calque d’arrière-plan","Hintergrundebene"):tr("描述第 {index} 层需要保留的内容","Describe what to keep in layer {index}","レイヤー{index}に残す内容を説明","{index} 레이어에 남길 내용을 설명하세요","Décrivez le contenu à conserver dans le calque {index}","Beschreiben Sie den Inhalt für Ebene {index}").replace("{index}",String(index+1))} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-[#102235]"/></label>)}</>}</> : <p className="text-xs text-amber-600">{tr("当前使用 GrsAI。手动指定图层需切换到 BananaAPI。","GrsAI is currently selected. Switch to BananaAPI to specify layers manually.","現在GrsAIを使用中です。レイヤーを手動指定するにはBananaAPIに切り替えてください。","현재 GrsAI를 사용 중입니다. 레이어를 직접 지정하려면 BananaAPI로 전환하세요.","GrsAI est actuellement sélectionné. Passez à BananaAPI pour définir les calques manuellement.","GrsAI ist derzeit ausgewählt. Wechseln Sie zu BananaAPI, um Ebenen manuell festzulegen.")}</p>}</div>}
                      {nanoProvider === "bananaapi" && nanoMode === "background" && <div className="rounded-xl border border-slate-200 p-3 dark:border-white/10"><NanoMaskEditor sourceFile={nanoFileCount>0?filesListRef.current[0]||null:null} onMaskChange={setNanoMaskFile}/></div>}
                      <div className="space-y-2"><label htmlFor="nano-custom-prompt" className="text-xs font-semibold text-slate-500">{nanoMaskFile?tr("局部修改描述词（选填）","Local edit prompt (optional)","部分編集プロンプト（任意）","부분 수정 프롬프트(선택 사항)","Instruction de modification locale (facultatif)","Prompt für lokale Änderungen (optional)"):tr("描述词（选填）","Prompt (optional)","プロンプト（任意）","프롬프트(선택 사항)","Instruction (facultatif)","Prompt (optional)")}</label><textarea id="nano-custom-prompt" value={nanoCustomPrompt} onChange={event=>setNanoCustomPrompt(event.target.value)} onFocus={()=>setIsNanoPromptFocused(true)} onBlur={()=>setIsNanoPromptFocused(false)} placeholder={isNanoPromptFocused?"":nanoMode==="layers"?tr("例如：请将人物、文字和装饰元素分别拆分为独立图层。","e.g. Separate the person, text, and decorative elements into individual layers.","例：人物、文字、装飾要素をそれぞれ独立したレイヤーに分けてください。","예: 인물, 텍스트, 장식 요소를 각각 별도 레이어로 분리하세요.","Ex. : séparez la personne, le texte et les éléments décoratifs en calques distincts.","z. B. Person, Text und Dekorationselemente in einzelne Ebenen aufteilen."):nanoMaskFile?tr("例如：将蒙版标记区域替换为纯白背景。","e.g. Replace the masked area with a pure white background.","例：マスクした領域を真っ白な背景に置き換えてください。","예: 마스크로 표시한 영역을 순백색 배경으로 바꾸세요.","Ex. : remplacez la zone masquée par un fond blanc uni.","z. B. den maskierten Bereich durch einen reinweißen Hintergrund ersetzen."):tr("例如：保留发丝、衣物边缘和透明饰品，移除背景。","e.g. Preserve fine hair, clothing edges, and transparent accessories while removing the background.","例：髪の毛、衣服の輪郭、透明なアクセサリーを残して背景を削除してください。","예: 잔머리, 옷 가장자리, 투명 액세서리를 보존하고 배경을 제거하세요.","Ex. : conservez les cheveux fins, les contours des vêtements et les accessoires transparents.","z. B. feine Haare, Kleidungskanten und transparente Accessoires erhalten und den Hintergrund entfernen.")} rows={3} maxLength={4000} className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm leading-5 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-400/10 dark:border-white/10 dark:bg-[#102235]"/></div>
                      <div className="space-y-2"><label htmlFor="nano-image-size" className="text-xs font-semibold text-slate-500">{tr("输出尺寸","Output size","出力サイズ","출력 크기","Taille de sortie","Ausgabegröße")}</label><div className="relative"><button id="nano-image-size" type="button" aria-haspopup="listbox" aria-expanded={isNanoSizeMenuOpen} onClick={() => setIsNanoSizeMenuOpen(open=>!open)} className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-sm dark:border-white/10 dark:bg-[#102235]"><span>{nanoImageSize} · {nanoImageSize==="1K"?tr("标准","Standard","標準","표준","Standard","Standard"):nanoImageSize==="2K"?tr("高清","High resolution","高解像度","고해상도","Haute résolution","Hohe Auflösung"):nanoImageSize==="4K"?tr("超高清","Ultra high resolution","超高解像度","초고해상도","Ultra haute résolution","Ultrahohe Auflösung"):tr("极致超高清","Maximum resolution","最高解像度","최고 해상도","Résolution maximale","Maximale Auflösung")}（{nanoSizePointsCosts[nanoImageSize]} {tr("积分","points","ポイント","포인트","points","Punkte")}）</span><IconChevronRight className={cn("size-4 rotate-90 transition",isNanoSizeMenuOpen&&"-rotate-90")}/></button>{isNanoSizeMenuOpen && <><button type="button" aria-label={tr("关闭尺寸选项","Close size options","サイズ選択を閉じる","크기 옵션 닫기","Fermer les options de taille","Größenoptionen schließen")} className="fixed inset-0 z-30" onClick={()=>setIsNanoSizeMenuOpen(false)}/><div role="listbox" aria-labelledby="nano-image-size" className="absolute left-0 right-0 top-full z-40 mt-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-[#102235]">{([["1K",tr("标准","Standard","標準","표준","Standard","Standard")],["2K",tr("高清","High resolution","高解像度","고해상도","Haute résolution","Hohe Auflösung")],["4K",tr("超高清","Ultra high resolution","超高解像度","초고해상도","Ultra haute résolution","Ultrahohe Auflösung")],...(nanoProvider==="bananaapi"?[["8K",tr("极致超高清","Maximum resolution","最高解像度","최고 해상도","Résolution maximale","Maximale Auflösung")]]:[])] as ["1K"|"2K"|"4K"|"8K",string][]).map(([size,label])=><button key={size} type="button" role="option" aria-selected={nanoImageSize===size} onClick={()=>{setNanoImageSize(size);setIsNanoSizeMenuOpen(false);}} className={cn("flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm hover:bg-slate-50 dark:hover:bg-white/5",nanoImageSize===size&&"bg-violet-50 font-semibold text-violet-700 dark:bg-violet-400/10 dark:text-violet-300")}><span>{size} · {label}</span><span className="rounded-md bg-violet-50 px-2 py-1 text-xs font-semibold text-violet-700 dark:bg-violet-400/10 dark:text-violet-300">{nanoSizePointsCosts[size]} 积分</span></button>)}</div></>}</div></div>
                      {nanoMode==="background" && <div className="space-y-2"><p className="text-xs font-semibold text-slate-500">{tr("精细细节保留","Fine detail preservation","細部の保持","세부 묘사 보존","Préservation des détails fins","Feine Details erhalten")}</p><div className="grid grid-cols-2 gap-2">{([["hair",tr("头发与细微发丝","Hair and fine strands","髪の毛や細い毛","머리카락 및 잔머리","Cheveux et mèches fines","Haare und feine Strähnen")],["transparent",tr("透明材质","Transparent materials","透明素材","투명 소재","Matières transparentes","Transparente Materialien")],["texture",tr("原始颜色与纹理","Original colors and textures","元の色と質感","원래 색상 및 질감","Couleurs et textures d’origine","Originalfarben und Texturen")],["text",tr("文字与标志","Text and logos","文字やロゴ","텍스트 및 로고","Textes et logos","Text und Logos")],["holes",tr("镂空与孔洞区域","Cutouts and holes","抜きや穴の部分","뚫린 부분 및 구멍","Découpes et zones ajourées","Aussparungen und Löcher")]] as const).map(([value,label])=><label key={value} className="flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-2 text-xs dark:border-white/10"><input type="checkbox" checked={preserveDetails.includes(value)} onChange={event=>setPreserveDetails(current=>event.target.checked?[...current,value]:current.filter(item=>item!==value))} className="size-3.5 accent-violet-600"/>{label}</label>)}</div></div>}
                      {nanoMode === "background" && nanoProvider === "grsai" && <div className="space-y-3 rounded-xl border border-violet-200 bg-violet-50/70 p-3 dark:border-violet-400/20 dark:bg-violet-400/5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0"><div className="flex items-center gap-2"><IconSparkles size={16} className="text-violet-600 dark:text-violet-300"/><p className="text-sm font-semibold text-violet-900 dark:text-violet-100">{tr("混合智能修图","Hybrid AI refinement","ハイブリッドAI補正","하이브리드 AI 보정","Retouche IA hybride","Hybride KI-Verfeinerung")}</p></div><p className="mt-1 text-[11px] leading-5 text-violet-700/80 dark:text-violet-200/70">{tr("先由 Nano Banana 3 抠图，再由 GPT Image 2.6 清理主体周围的残留像素、碎片和杂边。","Nano Banana 3 removes the background first, then GPT Image 2.6 cleans stray pixels, fragments, and rough edges around the subject.","Nano Banana 3で背景を削除した後、GPT Image 2.6で被写体周辺の不要なピクセルや境界を整えます。","Nano Banana 3가 배경을 제거한 다음 GPT Image 2.6이 피사체 주변의 불필요한 픽셀과 가장자리를 정리합니다.","Nano Banana 3 détoure d’abord le sujet, puis GPT Image 2.6 nettoie les pixels et contours résiduels.","Nano Banana 3 entfernt zuerst den Hintergrund; GPT Image 2.6 bereinigt anschließend Pixelreste und Kanten.")}</p></div>
                          <label className="relative inline-flex shrink-0 cursor-pointer items-center"><input type="checkbox" checked={nanoHybridCleanupRequested} disabled={!nanoHybridCleanupEnabled} onChange={e=>setNanoHybridCleanupRequested(e.target.checked)} className="peer sr-only"/><span className="h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-violet-600 peer-disabled:cursor-not-allowed peer-disabled:opacity-50 after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5"/></label>
                        </div>
                        {!nanoHybridCleanupEnabled ? <p className="rounded-lg bg-white/70 px-3 py-2 text-xs text-amber-700 dark:bg-black/10 dark:text-amber-300">{tr("该功能暂未由管理员开放。","This feature has not been enabled by the administrator.","この機能は管理者によってまだ有効化されていません。","관리자가 아직 이 기능을 활성화하지 않았습니다.","Cette fonction n’a pas encore été activée par l’administrateur.","Diese Funktion wurde vom Administrator noch nicht aktiviert.")}</p> : <><div className="space-y-2"><p className="text-xs font-semibold text-violet-900 dark:text-violet-100">{tr("精修强度","Refinement level","補正レベル","보정 강도","Niveau de retouche","Verfeinerungsstufe")}</p><div className="grid grid-cols-2 gap-2"><button type="button" aria-pressed={nanoHybridCleanupLevel==="standard"} onClick={()=>setNanoHybridCleanupLevel("standard")} className={cn("rounded-lg border px-3 py-2 text-left text-xs transition",nanoHybridCleanupLevel==="standard"?"border-violet-500 bg-white font-semibold text-violet-700 shadow-sm dark:bg-[#102235] dark:text-violet-200":"border-violet-200/70 bg-white/50 text-violet-800 dark:border-white/10 dark:bg-white/5 dark:text-violet-200")}><span className="block">{tr("标准清理","Standard cleanup","標準クリーニング","표준 정리","Nettoyage standard","Standardbereinigung")}</span><span className="mt-1 block text-[10px] opacity-70">{tr("清除明显碎片，保留自然边缘","Remove obvious artifacts, keep natural edges","目立つ残留物を除去し自然な輪郭を維持","눈에 띄는 잔여물을 제거하고 자연스러운 가장자리 유지","Supprime les artefacts visibles en conservant les contours naturels","Entfernt sichtbare Artefakte und erhält natürliche Kanten")}</span></button><button type="button" aria-pressed={nanoHybridCleanupLevel==="detailed"} onClick={()=>setNanoHybridCleanupLevel("detailed")} className={cn("rounded-lg border px-3 py-2 text-left text-xs transition",nanoHybridCleanupLevel==="detailed"?"border-violet-500 bg-white font-semibold text-violet-700 shadow-sm dark:bg-[#102235] dark:text-violet-200":"border-violet-200/70 bg-white/50 text-violet-800 dark:border-white/10 dark:bg-white/5 dark:text-violet-200")}><span className="block">{tr("精细清理","Detailed cleanup","詳細クリーニング","정밀 정리","Nettoyage détaillé","Detailbereinigung")}</span><span className="mt-1 block text-[10px] opacity-70">{tr("更仔细检查杂边与孤立像素","Inspect stray pixels and rough edges more closely","不要なピクセルや輪郭をより細かく確認","불필요한 픽셀과 가장자리를 더 세밀하게 검사","Examine plus attentivement les pixels et contours résiduels","Prüft Pixelreste und Kanten besonders sorgfältig")}</span></button></div></div><label className="block space-y-1"><span className="text-xs font-semibold text-violet-900 dark:text-violet-100">{tr("补充修图要求（选填）","Additional refinement instructions (optional)","追加の補正指示（任意）","추가 보정 지침(선택 사항)","Instructions supplémentaires (facultatif)","Zusätzliche Anweisungen (optional)")}</span><textarea value={nanoHybridCleanupPrompt} onChange={e=>setNanoHybridCleanupPrompt(e.target.value.slice(0,1000))} rows={2} maxLength={1000} placeholder={tr("例如：重点清理主体右侧的漂浮碎片，保留细小发丝。","e.g. Focus on floating fragments to the right of the subject while preserving fine hair.","例：被写体の右側にある浮遊片を重点的に除去し、細い髪は残してください。","예: 피사체 오른쪽의 떠다니는 조각을 집중적으로 제거하고 잔머리는 보존하세요.","Ex. : nettoyez surtout les fragments à droite du sujet en préservant les cheveux fins.","z. B. schwebende Fragmente rechts vom Motiv entfernen und feine Haare erhalten.")} className="w-full resize-y rounded-lg border border-violet-200 bg-white px-3 py-2 text-xs leading-5 text-slate-800 outline-none focus:border-violet-400 dark:border-white/10 dark:bg-[#102235] dark:text-slate-100"/></label><p className="text-[10px] text-violet-700/80 dark:text-violet-200/70">{tr("额外消耗","Additional cost","追加料金","추가 비용","Coût supplémentaire","Zusatzkosten")}：{nanoHybridCleanupPointsCost} {tr("积分 / 张","points / image","ポイント / 枚","포인트 / 장","points / image","Punkte / Bild")}</p></>}
                      </div>}
                      <div className="rounded-xl bg-violet-50 p-3 dark:bg-violet-400/5"><div className="flex items-center justify-between"><span className="text-xs text-violet-700 dark:text-violet-300">{tr("预计消耗积分","Estimated points","予想消費ポイント","예상 소모 포인트","Points estimés","Voraussichtliche Punkte")}</span><span className="text-lg font-bold text-violet-800 dark:text-violet-200">{nanoSizePointsCosts[nanoImageSize] + (nanoMode === "background" && nanoProvider === "grsai" && nanoHybridCleanupEnabled && nanoHybridCleanupRequested ? nanoHybridCleanupPointsCost : 0)}</span></div><p className="mt-1 text-[10px] text-violet-600/70 dark:text-violet-300/70">{tr("按所选输出尺寸计费，提交前请确认参数。","Charges depend on the selected output size. Confirm settings before submitting.","選択した出力サイズに応じて課金されます。送信前に設定を確認してください。","선택한 출력 크기에 따라 포인트가 차감됩니다. 제출 전에 설정을 확인하세요.","La facturation dépend de la taille choisie. Vérifiez les paramètres avant l’envoi.","Die Kosten richten sich nach der Ausgabegröße. Prüfen Sie die Einstellungen vor dem Absenden.")}</p></div>
                      <Button type="button" className="h-11 w-full bg-violet-600 font-semibold text-white hover:bg-violet-700" disabled={nanoFileCount===0||isProcessing||isUploading} onClick={event=>{if(nanoMaskFile&&nanoFileCount!==1){setProcessingError(tr("使用蒙版编辑时，请一次只上传一张图片。","Only one image can be uploaded when using mask editing.","マスク編集では一度に1枚の画像のみアップロードできます。","마스크 편집을 사용할 때는 한 번에 한 장의 이미지만 업로드할 수 있습니다.","Une seule image peut être importée avec l’édition par masque.","Bei der Maskenbearbeitung kann jeweils nur ein Bild hochgeladen werden."));setState("error");return;}processingScrollPositionRef.current=window.scrollY;event.currentTarget.blur();setState("processing");}}>{isProcessing||isUploading?<><IconLoader size={17} className="animate-spin"/>{tr("正在处理...","Processing…","処理中…","처리 중…","Traitement…","Verarbeitung läuft…")}</>:<><IconSparkles size={17}/>{tr("确认并开始处理","Confirm and process","確認して処理を開始","확인하고 처리 시작","Confirmer et traiter","Bestätigen und verarbeiten")}</>}</Button>
                    </div>
                </aside>}
              </div>

              <section id="workspace-history" className="mt-8 border-t border-slate-200 pt-6 dark:border-white/10">
                <div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="flex items-center gap-2 text-base font-semibold"><IconHistory size={18}/>{tr("处理历史","Processing history","処理履歴","처리 기록","Historique des traitements","Verarbeitungsverlauf")} <span className="text-xs font-normal text-slate-400">({history.length})</span></h2><p className="mt-1 text-xs text-slate-400">{tr("最近处理的图片会保存在这里。","Your recently processed images will appear here.","最近処理した画像がここに表示されます。","최근 처리한 이미지가 여기에 표시됩니다.","Vos images récemment traitées apparaîtront ici.","Ihre zuletzt verarbeiteten Bilder erscheinen hier.")}</p></div>{history.length>0&&<Button variant="ghost" size="sm" disabled={isDeletingAll} onClick={handleDeleteAllHistory} className="text-rose-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-400/10">{isDeletingAll?<IconLoader className="size-4 animate-spin"/>:<IconTrash className="size-4"/>}{t("deleteAll")}</Button>}</div>
                {isLoadingHistory&&history.length===0?<div className="flex justify-center py-10"><IconLoader className="size-7 animate-spin text-slate-400"/></div>:history.length===0?<div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-9 text-center dark:border-white/10 dark:bg-white/[.02]"><IconHistory className="mx-auto mb-2 size-8 text-slate-300"/><p className="text-sm font-medium text-slate-500">{t("noHistory")}</p><p className="mt-1 text-xs text-slate-400">{t("historyHint")}</p></div>:<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{history.map(item=><HistoryCard key={item.id} item={item} isShowingOriginal={showOriginalMap[item.id]??false} onToggleOriginal={()=>setShowOriginalMap(prev=>({...prev,[item.id]:!prev[item.id]}))} onDeleteHistory={handleDeleteHistory}/>)}</div>}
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
            <h2 id="nano-timeout-title" className="text-lg font-semibold">{tr("图片处理超时","Image processing timed out","画像処理がタイムアウトしました","이미지 처리 시간 초과","Délai de traitement dépassé","Zeitüberschreitung bei der Bildverarbeitung")}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{tr("本次处理等待时间较长，暂时没有收到处理结果。任务可能仍在后台处理中，请先到处理历史中查看结果，不要立即重复提交，以免产生重复扣费。","This request is taking longer than expected and no result has arrived yet. The task may still be running. Check your history before submitting again to avoid duplicate charges.","処理に時間がかかっており、まだ結果を受信していません。タスクはバックグラウンドで続行中の可能性があります。二重課金を避けるため、再送信する前に履歴を確認してください。","처리가 예상보다 오래 걸리고 아직 결과가 도착하지 않았습니다. 작업이 백그라운드에서 계속 실행 중일 수 있습니다. 중복 과금을 피하려면 다시 제출하기 전에 기록을 확인하세요.","Cette opération prend plus de temps que prévu et aucun résultat n’a encore été reçu. La tâche est peut-être toujours en cours. Consultez l’historique avant de réessayer afin d’éviter une double facturation.","Dieser Vorgang dauert länger als erwartet und es liegt noch kein Ergebnis vor. Der Auftrag läuft möglicherweise im Hintergrund weiter. Prüfen Sie den Verlauf vor einer erneuten Übermittlung, um doppelte Kosten zu vermeiden.")}</p>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">{tr("如果历史记录中没有结果，但积分已扣除，请联系管理员核查。","If no result appears in your history but points were deducted, contact the administrator.","履歴に結果がないのにポイントが差し引かれている場合は、管理者にお問い合わせください。","기록에 결과가 없는데 포인트가 차감되었다면 관리자에게 문의하세요.","Si aucun résultat n’apparaît dans l’historique alors que des points ont été débités, contactez l’administrateur.","Wenn kein Ergebnis im Verlauf erscheint, aber Punkte abgezogen wurden, wenden Sie sich an den Administrator.")}</p>
            <div className="mt-5">
              <Button className="h-10 min-h-10 w-full px-4 py-2" onClick={() => setShowNanoTimeout(false)}>{tr("知道了","Got it","了解","확인","Compris","Verstanden")}</Button>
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
            <h2 id="insufficient-points-title" className="text-lg font-semibold">{tr("积分不足","Insufficient points","ポイント不足","포인트 부족","Points insuffisants","Nicht genügend Punkte")}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{tr("当前积分不足以完成本次图片处理，请充值积分后再试。","You do not have enough points for this image. Please top up and try again.","今回の画像処理に必要なポイントが不足しています。チャージして再試行してください。","이번 이미지 처리에 필요한 포인트가 부족합니다. 충전 후 다시 시도하세요.","Vous ne disposez pas d’assez de points pour traiter cette image. Rechargez votre solde puis réessayez.","Sie haben nicht genügend Punkte für diese Bildverarbeitung. Bitte laden Sie Ihr Guthaben auf und versuchen Sie es erneut.")}</p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <Button variant="outline" className="h-10 min-h-10 flex-1 px-4 py-2" onClick={() => setShowInsufficientPoints(false)}>{tr("知道了","Got it","了解","확인","Compris","Verstanden")}</Button>
              <Button className="h-10 min-h-10 flex-1 px-4 py-2" onClick={() => router.push("/recharge")}>{tr("去充值","Top up","チャージする","충전하기","Recharger","Aufladen")}</Button>
            </div>
          </div>
        </div>
      )}

      <div className="hidden md:block pb-20 xl:pb-0"><Footer showFriendLinks={false} alwaysShow /></div>
    </>
  );
}
