"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@workspace/ui/components/button";
import {
  IconCloudDownload,
  IconLoader,
  IconPhoto,
  IconTrash,
} from "@tabler/icons-react";
import { cn } from "@workspace/ui/lib/utils";
import type { HistoryItem } from "@/app/workspace/page";
import { useLanguage } from "@/components/language-provider";
import ImageEditor from "@/components/ImageEditor";
import ImagePreview from "@/components/ImagePreview";
import RetentionNotice from "@/components/RetentionNotice";

export default function HistoryCard({
  item,
  isShowingOriginal,
  onToggleOriginal,
  onDeleteHistory,
}: {
  item: HistoryItem;
  isShowingOriginal: boolean;
  onToggleOriginal: () => void;
  onDeleteHistory: (id: string) => void;
}) {
  const { t, language } = useLanguage();
  const displaySrc =
    isShowingOriginal && item.sourceUrl ? item.sourceUrl : item.resultUrl;

  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  const isLoading = loadedSrc !== displaySrc;

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth !== 0) {
      setTimeout(() => setLoadedSrc(displaySrc), 0);
    }
  }, [displaySrc]);

  return (
    <>
      <div className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border/70 bg-card/80 p-3.5 shadow-sm backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-primary/25 hover:shadow-xl hover:shadow-primary/5 sm:p-4">
        <div className="relative mb-3 flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border border-border/60 bg-[linear-gradient(45deg,hsl(var(--muted))_25%,transparent_25%,transparent_75%,hsl(var(--muted))_75%),linear-gradient(45deg,hsl(var(--muted))_25%,transparent_25%,transparent_75%,hsl(var(--muted))_75%)] [background-position:0_0,9px_9px] [background-size:18px_18px]">
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/50 backdrop-blur-xs z-10">
              <IconLoader className="size-8 animate-spin text-muted-foreground" />
            </div>
          )}

          <button
            type="button"
            disabled={isLoading}
            onClick={() => setPreviewOpen(true)}
            aria-label={`放大预览：${item.originalName}`}
            title="点击放大预览"
            className="absolute inset-0 z-0 flex h-full w-full cursor-zoom-in items-center justify-center disabled:cursor-wait"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={displaySrc}
              alt={item.originalName}
              onLoad={() => setLoadedSrc(displaySrc)}
              onError={() => setLoadedSrc(displaySrc)}
              className={cn(
                "h-full w-full object-contain p-2 transition-opacity duration-200",
                isLoading ? "opacity-0" : "opacity-100"
              )}
            />
          </button>

          {item.sourceUrl && (
            <button
              type="button"
              disabled={isLoading}
              onClick={onToggleOriginal}
              className="absolute bottom-2 right-2 px-2.5 py-1 rounded-md bg-background/80 backdrop-blur text-xs font-medium border shadow hover:bg-background transition-colors flex items-center gap-1 cursor-pointer z-20 disabled:opacity-75 disabled:cursor-not-allowed"
              title={t("original")}
            >
              {isLoading ? (
                <IconLoader className="size-3.5 animate-spin" />
              ) : (
                <IconPhoto size={14} />
              )}
              <span>{isShowingOriginal ? t("original") : "Nobe"}</span>
            </button>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-0.5 min-w-0">
            <p className="text-sm font-medium truncate" title={item.originalName}>
              {item.originalName}
            </p>
            <p className="text-xs text-muted-foreground">
              {new Date(item.createdAt).toLocaleString(language === "zh" ? "zh-CN" : "en-GB", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
            <RetentionNotice expiresAt={item.expiresAt} language={language} />
            {item.layers && item.layers.length > 1 && (
              <div className="mt-2 rounded-lg border bg-muted/20 p-2">
                <p className="mb-1 text-xs font-medium text-muted-foreground">已拆分图层（{item.layers.length}）</p>
                <div className="flex flex-wrap gap-1.5">
                  {item.layers.map((layer) => (
                    <a key={layer.url} href={layer.url} download className="rounded-md border bg-background px-2 py-1 text-xs text-primary hover:bg-muted">
                      {layer.label} · 下载
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 mt-2">
            <Button size="sm" variant="outline" className="flex-1 cursor-pointer text-xs" onClick={() => setEditorOpen(true)}>{t("editImage")}</Button>
            <Button
              size="sm"
              variant="outline"
              className="flex-1 cursor-pointer text-xs"
              onClick={async () => {
                try {
                  const response = await fetch(item.resultUrl, { credentials: "same-origin", cache: "no-store" });
                  if (!response.ok) throw new Error(`Download failed (${response.status})`);
                  const blob = await response.blob();
                  const url = window.URL.createObjectURL(blob);
                  const link = document.createElement("a");
                  link.href = url;
                  link.download = `${item.originalName.replace(/\.[^/.]+$/, "")}-nobe.png`;
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                  window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
                } catch (error) {
                  console.error("Failed to download image", error);
                  window.open(item.resultUrl, "_blank");
                }
              }}
            >
              <IconCloudDownload size={16} />
              <span>{t("download")}</span>
            </Button>

            <Button
              size="sm"
              variant="ghost"
              className="text-red-500 hover:text-red-600 hover:bg-red-500/10 cursor-pointer px-2"
              title={t("deleteHistory")}
              onClick={() => onDeleteHistory(item.id)}
            >
              <IconTrash size={16} />
            </Button>
          </div>
        </div>
      </div>
      {editorOpen && <ImageEditor src={item.resultUrl} originalSrc={item.sourceUrl} originalName={item.originalName} onClose={() => setEditorOpen(false)} />}
      {previewOpen && <ImagePreview src={displaySrc} alt={item.originalName} onClose={() => setPreviewOpen(false)} />}
    </>
  );
}
