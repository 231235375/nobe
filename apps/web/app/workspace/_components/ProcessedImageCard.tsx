"use client";

import { useEffect, useRef, useState } from "react";
import ImageEditor from "@/components/ImageEditor";
import ImagePreview from "@/components/ImagePreview";
import { Button } from "@workspace/ui/components/button";
import { IconCloudDownload, IconLoader } from "@tabler/icons-react";
import { cn } from "@workspace/ui/lib/utils";
import { useLanguage } from "@/components/language-provider";
import RetentionNotice from "@/components/RetentionNotice";

export default function ProcessedImageCard({
  src,
  originalSrc,
  originalName,
  expiresAt,
  label,
}: {
  src: string;
  originalSrc?: string;
  originalName: string;
  expiresAt: string;
  label?: string;
}) {
  const { t, language } = useLanguage();
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  const isLoading = loadedSrc !== src;

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth !== 0) {
      setTimeout(() => setLoadedSrc(src), 0);
    }
  }, [src]);

  const handleDownload = async () => {
    try {
      const response = await fetch(src, { credentials: "same-origin", cache: "no-store" });
      if (!response.ok) throw new Error(`Download failed (${response.status})`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${originalName.replace(/\.[^/.]+$/, "")}-nobe.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (error) {
      console.error("Failed to download image", error);
      window.open(src, "_blank");
    }
  };

  return (
    <>
      <div className={cn(
        "group relative flex w-full max-w-xs flex-col justify-between overflow-hidden rounded-[22px] border bg-card p-3.5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/10 sm:p-4",
        label ? "border-primary/30 bg-gradient-to-b from-primary/[0.035] to-card shadow-primary/5 hover:border-primary/55" : "border-border/70 hover:border-primary/25 hover:shadow-primary/5"
      )}>
        {label && (
          <div className="mb-3 flex items-center justify-between gap-2 rounded-xl bg-primary/[0.06] px-2.5 py-2">
            <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              {label}
            </span>
            <span className="text-[11px] font-medium text-muted-foreground">{t("layerFiles")}</span>
          </div>
        )}
        <div className="relative mb-3 flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border border-border/60 bg-[linear-gradient(45deg,hsl(var(--muted))_25%,transparent_25%,transparent_75%,hsl(var(--muted))_75%),linear-gradient(45deg,hsl(var(--muted))_25%,transparent_25%,transparent_75%,hsl(var(--muted))_75%)] [background-position:0_0,9px_9px] [background-size:18px_18px]">
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/50 backdrop-blur-xs z-10">
              <IconLoader className="size-8 animate-spin text-muted-foreground" />
            </div>
          )}

          <button
            type="button"
            disabled={isLoading}
            onClick={() => setPreviewOpen(true)}
            aria-label={`放大预览：${originalName}`}
            title="点击放大预览"
            className="absolute inset-0 z-0 flex h-full w-full cursor-zoom-in items-center justify-center disabled:cursor-wait"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={src}
              alt={originalName}
              onLoad={() => setLoadedSrc(src)}
              onError={() => setLoadedSrc(src)}
              className={cn(
                "h-full w-full object-contain p-2 transition-opacity duration-200",
                isLoading ? "opacity-0" : "opacity-100"
              )}
            />
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-0.5 min-w-0">
            <p
              className={cn("truncate text-sm font-medium text-center w-full", label && "text-xs text-muted-foreground")}
              title={originalName}
            >
              {originalName}
            </p>
            <RetentionNotice expiresAt={expiresAt} language={language} />
          </div>

          <div className="flex items-center gap-2 mt-2 w-full">
            <Button size="sm" variant="outline" className="flex-1 cursor-pointer text-xs" onClick={() => setEditorOpen(true)}>
              <span>{t("editImage")}</span>
            </Button>
            <Button
              size="sm"
              variant="default"
              className="flex-1 cursor-pointer text-xs"
              onClick={handleDownload}
            >
              <IconCloudDownload size={16} />
              <span>{t("download")}</span>
            </Button>
          </div>
        </div>
      </div>
      {editorOpen && <ImageEditor src={src} originalSrc={originalSrc} originalName={originalName} onClose={() => setEditorOpen(false)} />}
      {previewOpen && <ImagePreview src={src} alt={originalName} onClose={() => setPreviewOpen(false)} />}
    </>
  );
}
