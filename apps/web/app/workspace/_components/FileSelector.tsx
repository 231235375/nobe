"use client";

import { useEffect } from "react";
import { formatBytes, useFileUpload } from "@/hooks/use-file-upload";
import { Button } from "@workspace/ui/components/button";
import { cn } from "@workspace/ui/lib/utils";
import {
  IconAlertCircle,
  IconPhotoPlus,
  IconTrash,
  IconArrowNarrowRight,
  IconPhoto,
} from "@tabler/icons-react";
import type { State } from "@/app/workspace/_components/WorkspaceApp";
import { useLanguage } from "@/components/language-provider";

export default function FileSelector({
  className,
  filesListRef,
  setState,
  showContinue = true,
  onFilesChange,
  singleImageMode = false,
  dropAreaClassName,
}: {
  className?: string;
  filesListRef: {
    current: File[];
  };
  setState: (value: State) => void;
  showContinue?: boolean;
  onFilesChange?: (count: number) => void;
  singleImageMode?: boolean;
  dropAreaClassName?: string;
}) {
  const { t } = useLanguage();
  const [
    { files, isDragging, errors },
    {
      handleDragEnter,
      handleDragLeave,
      handleDragOver,
      handleDrop,
      openFileDialog,
      removeFile,
      clearFiles,
      getInputProps,
    },
  ] = useFileUpload({
    multiple: !singleImageMode,
    accept: "image/jpeg,image/png,image/webp",
    maxFiles: singleImageMode ? 1 : 10,
    maxSize: 50 * 1024 * 1024, // 50 MB
  });

  useEffect(() => {
    const selectedFiles = files
      .map((f) => f.file)
      .filter((file): file is File => file instanceof File);
    filesListRef.current = selectedFiles;
    onFilesChange?.(selectedFiles.length);
  }, [files, filesListRef, onFilesChange]);

  const handleContinue = () => {
    setState("processing");
  };

  return (
    <div className={cn("flex flex-col gap-2 rounded-xl", singleImageMode ? "p-0" : "border p-5", className)}>
      {/* Drop area: hide immediately after one Nano image is selected */}
      {!(singleImageMode && files.length > 0) && <div
        role="button"
        onClick={openFileDialog}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        data-dragging={isDragging || undefined}
        className={cn("flex min-h-40 flex-col items-center justify-center rounded-xl border border-dashed border-input p-4 transition-colors hover:cursor-cell hover:bg-accent/50 has-disabled:pointer-events-none has-disabled:opacity-50 has-[input:focus]:border-ring has-[input:focus]:ring-[3px] has-[input:focus]:ring-ring/50 data-[dragging=true]:bg-accent/50", dropAreaClassName)}
      >
        <input
          {...getInputProps()}
          className="sr-only"
          aria-label={t("addImage")}
        />

        <div className="flex flex-col items-center justify-center text-center">
          <div
            className="mb-4 grid size-14 shrink-0 place-items-center rounded-2xl bg-sky-100 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300"
            aria-hidden="true"
          >
            <IconPhotoPlus className="size-7" />
          </div>
          <p className="mb-2 text-sm font-semibold text-slate-800 dark:text-slate-100">{singleImageMode ? t("addImage") : t("addImage")}</p>
          <p className="mb-2 text-xs text-slate-400">
            {t("dragDrop")}
          </p>
          {!singleImageMode && (
            <div className="flex flex-wrap justify-center gap-1 text-sm text-muted-foreground/70">
              <span>{t("maxFiles")}</span>
              <span> • </span>
              <span>{t("each")}</span>
            </div>
          )}
        </div>
      </div>}

      {errors.length > 0 && (
        <div
          className="flex items-center gap-1 text-xs text-destructive"
          role="alert"
        >
          <IconAlertCircle className="size-3 shrink-0" />
          <span>{errors[0]}</span>
        </div>
      )}

      {/* File list */}
      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((file) => (
            <div
              key={file.id}
              className={cn("flex items-center justify-between gap-3 rounded-xl border p-3 pe-3", singleImageMode && "flex-col items-stretch border-0 p-0")}
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <div className={cn("flex aspect-square size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border", singleImageMode && "mx-auto aspect-auto h-auto w-full max-w-[720px] rounded-xl border-0")}>
                  {file.file instanceof File ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={file.preview}
                      alt={file.file.name}
                      className={cn("h-full w-full rounded object-cover", singleImageMode && "max-h-[420px] min-h-40 w-full object-contain bg-transparent")}
                    />
                  ) : (
                    <IconPhoto
                      className="size-5 opacity-70"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <div className={cn("flex min-w-0 flex-col gap-0.5", singleImageMode && "w-full text-center")}>
                  <p className="truncate text-sm font-medium">
                    {file.file.name}
                  </p>
                  <div className="flex flex-wrap justify-start gap-1 text-xs text-muted-foreground">
                    <span>{formatBytes(file.file.size)}</span>
                    <span> • </span>
                    <span>
                      {file.addedAt
                        ? new Date(file.addedAt).toLocaleDateString(undefined, {
                            year: "numeric",
                            month: "2-digit",
                            day: "2-digit",
                          })
                        : "Unknown Date"}
                    </span>
                    <span> • </span>
                    <span>
                      {file.addedAt
                        ? new Date(file.addedAt).toLocaleTimeString(undefined, {
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })
                        : "Unknown Time"}
                    </span>
                  </div>
                </div>
              </div>

              <Button
                size={singleImageMode ? "default" : "icon"}
                variant={singleImageMode ? "secondary" : "ghost"}
                className={cn(
                  "-me-2 size-8 text-muted-foreground/80 hover:bg-transparent hover:text-foreground hover:cursor-pointer",
                  singleImageMode && "mt-2 h-11 min-w-32 self-center rounded-lg border border-primary/20 bg-primary/10 px-5 text-sm font-medium text-primary shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/15 hover:text-primary"
                )}
                onClick={() => removeFile(file.id)}
                aria-label={singleImageMode ? t("replaceImage") : "Remove file"}
              >
                {!singleImageMode && <IconTrash className="size-4 text-red-400" aria-hidden="true" />}
                {singleImageMode && <span>{t("replaceImage")}</span>}
              </Button>
            </div>
          ))}

          {/* Action buttons */}
          {files.length > 0 && !singleImageMode && (
            <div className="flex justify-between items-center mt-5">
              <Button
                size="sm"
                variant="secondary"
                className="leading-tight hover:cursor-pointer"
                onClick={clearFiles}
              >
                <IconTrash className="size-4" aria-hidden="true" />
                <span>{t("removeAll")}</span>
              </Button>

              {showContinue && (
                <Button
                  size="sm"
                  variant="default"
                  className="leading-tight hover:cursor-pointer"
                  onClick={handleContinue}
                >
                  <span>{t("continue")}</span>
                  <IconArrowNarrowRight className="size-4" aria-hidden="true" />
                </Button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
