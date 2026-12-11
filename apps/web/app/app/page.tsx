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
import Footer from "@/components/Footer";
import LanguageToggle from "@/components/LanguageToggle";\nimport MobileHeaderMenu from "@/components/MobileHeaderMenu";
import DynamicNavigation from "@/components/DynamicNavigation";
import SiteLogo from "@/components/SiteLogo";
import { useLanguage } from "@/components/language-provider";
import {
  IconCloudUpload,
  IconDots,
  IconLoader,
  IconAlertOctagon,
  IconHistory,
  IconTrash,
  IconPlus,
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
    { src: string; originalName: string }[]
  >([]);

  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [processingError, setProcessingError] = useState("");
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isDeletingAll, setIsDeletingAll] = useState(false);
  const [pointsBalance, setPointsBalance] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const [pointsHistory, setPointsHistory] = useState<{ id: string; amount: number; type: string; description: string | null; createdAt: string }[]>([]);
  const [showOriginalMap, setShowOriginalMap] = useState<
    Record<string, boolean>
  >({});

  const { data: session, isPending } = authClient.useSession();

  const fetchPoints = async () => {
    try {
      const res = await axios.get("/api/account/points");
      const balance = Number(res.data.balance) || 0;
      setPointsBalance(balance);
      setPointsHistory(res.data.transactions || []);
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
    const completed: { src: string; originalName: string }[] = [];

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
        completed.push({ src: image.resultUrl, originalName: image.originalName || file.name });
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
      <header className="sticky top-0 z-50 w-full px-6 md:px-10 py-2 md:py-4 border-b bg-background/80 backdrop-blur-md">
        <div className="flex justify-center items-center w-full">
          <div className="flex justify-between items-center w-full max-w-4xl">
            <Link
              href="/"
              className="flex justify-between items-center gap-2 hover:opacity-90"
            >
              <SiteLogo />
              <h1 className="text-2xl font-bold">Nobe</h1>
            </Link>

            <div className="flex items-center gap-2 sm:gap-3">
              <div className="hidden md:flex items-center gap-5">
                <DynamicNavigation surface="app" />
                <LanguageToggle />
                <AnimatedThemeToggler className="hover:cursor-pointer" />
                <span className="rounded-full border px-3 py-1 text-sm font-medium">{t("points")}: {pointsBalance}</span>
                <Link href="/referrals" className="text-sm text-muted-foreground hover:text-foreground">{t("inviteFriends")}</Link>
                {isAdmin && (
                  <Link href="/admin" className="inline-flex items-center rounded-lg border border-[#292929] bg-[#111111] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:border-[#444444] hover:bg-[#242424] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#777777] focus-visible:ring-offset-2">
                    {t("adminTitle")}
                  </Link>
                )}
              </div>
              <span className="hidden sm:inline-flex md:hidden rounded-full border px-2.5 py-1 text-xs font-medium">{t("points")}: {pointsBalance}</span>
              <AvatarDropdown session={session} />
              <MobileHeaderMenu authMode="authenticated" surface="app" isAdmin={isAdmin} />
            </div>
          </div>
        </div>
      </header>

      <main className="flex flex-col justify-center items-center min-h-[calc(100vh-70px)] w-full px-6 md:px-10 py-4 md:py-6">
        <section className="mt-6 w-full max-w-4xl rounded-xl border bg-card p-4 md:p-5">
          <h2 className="mb-3 font-semibold">{t("pointHistory")}</h2>
          {pointsHistory.length === 0 ? (
            <p className="text-sm text-muted-foreground">—</p>
          ) : (
            <div className="divide-y">
              {pointsHistory.map((entry) => {
                const label = entry.type === "signup_bonus" ? t("signupBonus")
                  : entry.type === "background_removal" ? t("processingCost")
                  : entry.type === "processing_refund" ? t("processingRefund")
                  : entry.type === "referral_reward" ? t("referralReward")
                  : entry.type === "referral_bonus" ? t("referralBonus")
                  : entry.type === "admin_adjustment" ? t("adminAdjustment")
                  : entry.type;
                return (
                  <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                    <div>
                      <p className="font-medium">{label}</p>
                      <p className="text-xs text-muted-foreground">{entry.description || new Date(entry.createdAt).toLocaleString()}</p>
                    </div>
                    <span className={entry.amount > 0 ? "font-semibold text-green-600" : "font-semibold"}>
                      {entry.amount > 0 ? "+" : ""}{entry.amount}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
        <section className="flex flex-col justify-center items-center w-full min-h-100">
          {state === "idle" && (
            <div className="flex flex-col items-center gap-6 w-full">
              <p className="text-lg font-medium">
                {t("addImages")}
              </p>
              <FileSelector
                filesListRef={filesListRef}
                setState={setState}
                className="w-full max-w-lg"
              />
            </div>
          )}

          {state === "processing" && (
            <div className="flex flex-col items-center gap-4">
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
            <div className="flex flex-col items-center gap-6 w-full">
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
                {processedImages.map(({ src, originalName }) => (
                  <ProcessedImageCard
                    key={src}
                    src={src}
                    originalName={originalName}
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

        <section className="flex flex-col items-center w-full max-w-4xl py-12 border-t mt-12">
          <div className="flex items-center justify-between w-full mb-8">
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
            <div className="flex flex-col items-center justify-center p-8 border border-dashed rounded-xl w-full text-center text-muted-foreground">
              <IconHistory className="size-10 mb-2 opacity-50" />
              <p className="font-medium">{t("noHistory")}</p>
              <p className="text-sm mt-1">
                {t("historyHint")}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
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

      <Footer />
    </>
  );
}
