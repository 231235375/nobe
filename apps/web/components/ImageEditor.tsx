"use client";

import { showErrorDialog } from "@/components/GlobalErrorDialog";

import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/components/language-provider";

type ImageEditorProps = {
  src: string;
  originalSrc?: string;
  originalName: string;
  onClose: () => void;
};

const EDGE_OFFSETS: Array<[number, number]> = [
  [-1, 0], [1, 0], [0, -1], [0, 1],
  [-1, -1], [1, -1], [-1, 1], [1, 1],
];

type EditorSettings = {
  transparent: boolean;
  background: string;
  opacity: number;
  rotation: number;
  scale: number;
  crop: number;
  feather: number;
  edge: number;
};

function drawTransformed(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  width: number,
  height: number,
  cropX: number,
  cropY: number,
  cropWidth: number,
  cropHeight: number,
  rotation: number,
  scale: number,
) {
  context.save();
  context.translate(width / 2, height / 2);
  context.rotate((rotation * Math.PI) / 180);
  context.scale(scale / 100, scale / 100);
  context.drawImage(
    image,
    cropX,
    cropY,
    cropWidth,
    cropHeight,
    -cropWidth / 2,
    -cropHeight / 2,
    cropWidth,
    cropHeight,
  );
  context.restore();
}

function buildMask(
  image: HTMLImageElement,
  width: number,
  height: number,
  cropX: number,
  cropY: number,
  cropWidth: number,
  cropHeight: number,
  rotation: number,
  scale: number,
  edge: number,
  feather: number,
) {
  let mask = document.createElement("canvas");
  mask.width = width;
  mask.height = height;
  let context = mask.getContext("2d");
  if (!context) throw new Error("Canvas is not supported in this browser.");

  drawTransformed(context, image, width, height, cropX, cropY, cropWidth, cropHeight, rotation, scale);
  context.globalCompositeOperation = "source-in";
  context.fillStyle = "#fff";
  context.fillRect(0, 0, width, height);
  context.globalCompositeOperation = "source-over";

  if (edge !== 0) {
    const temp = document.createElement("canvas");
    temp.width = width;
    temp.height = height;
    const tempContext = temp.getContext("2d");
    if (!tempContext) throw new Error("Canvas is not supported in this browser.");

    const radius = Math.abs(edge);
    if (edge > 0) {
      tempContext.globalCompositeOperation = "lighter";
      for (let y = -radius; y <= radius; y += radius) {
        for (let x = -radius; x <= radius; x += radius) {
          tempContext.drawImage(mask, x, y);
        }
      }
    } else {
      tempContext.drawImage(mask, 0, 0);
      tempContext.globalCompositeOperation = "destination-in";
      for (const [offsetX, offsetY] of EDGE_OFFSETS) {
        const x = offsetX * radius;
        const y = offsetY * radius;
        tempContext.drawImage(mask, x, y);
      }
    }
    tempContext.globalCompositeOperation = "source-over";
    mask = temp;
  }

  if (feather > 0) {
    const temp = document.createElement("canvas");
    temp.width = width;
    temp.height = height;
    const tempContext = temp.getContext("2d");
    if (!tempContext) throw new Error("Canvas is not supported in this browser.");
    tempContext.filter = `blur(${feather}px)`;
    tempContext.drawImage(mask, 0, 0);
    tempContext.filter = "none";
    mask = temp;
  }

  return mask;
}

export default function ImageEditor({ src, originalSrc, originalName, onClose }: ImageEditorProps) {
  const { t } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showOriginal, setShowOriginal] = useState(false);
  const [settings, setSettings] = useState<EditorSettings>({
    transparent: true,
    background: "#ffffff",
    opacity: 100,
    rotation: 0,
    scale: 100,
    crop: 0,
    feather: 0,
    edge: 0,
  });

  useEffect(() => {
    let active = true;
    const loadedImage = new Image();
    loadedImage.onload = () => {
      if (active) {
        setImage(loadedImage);
        setLoading(false);
      }
    };
    loadedImage.onerror = () => {
      if (active) {
        setError(t("editorLoadError"));
        setLoading(false);
      }
    };
    loadedImage.src = src;
    return () => {
      active = false;
      loadedImage.onload = null;
      loadedImage.onerror = null;
    };
  }, [src, t]);

  useEffect(() => {
    if (!image || !canvasRef.current) return;
    try {
      const cropRatio = settings.crop / 100;
      const cropX = image.naturalWidth * cropRatio;
      const cropY = image.naturalHeight * cropRatio;
      const cropWidth = image.naturalWidth - cropX * 2;
      const cropHeight = image.naturalHeight - cropY * 2;
      const sideways = settings.rotation === 90 || settings.rotation === 270;
      const width = Math.max(1, Math.round(sideways ? cropHeight : cropWidth));
      const height = Math.max(1, Math.round(sideways ? cropWidth : cropHeight));
      const canvas = canvasRef.current;
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas is not supported in this browser.");

      drawTransformed(context, image, width, height, cropX, cropY, cropWidth, cropHeight, settings.rotation, settings.scale);

      if (settings.edge !== 0 || settings.feather > 0 || settings.opacity !== 100) {
        const mask = buildMask(image, width, height, cropX, cropY, cropWidth, cropHeight, settings.rotation, settings.scale, settings.edge, settings.feather);
        const output = context.getImageData(0, 0, width, height);
        const alphaMask = mask.getContext("2d")?.getImageData(0, 0, width, height);
        if (!alphaMask) throw new Error("Could not create the image alpha mask.");
        for (let index = 3; index < output.data.length; index += 4) {
          output.data[index] = Math.round((alphaMask.data[index] ?? 0) * settings.opacity / 100);
        }
        context.putImageData(output, 0, 0);
      }

      if (!settings.transparent) {
        context.globalCompositeOperation = "destination-over";
        context.fillStyle = settings.background;
        context.fillRect(0, 0, width, height);
        context.globalCompositeOperation = "source-over";
      }
      setError("");
    } catch (drawError) {
      console.error("Image editor preview failed:", drawError);
      setError(t("editorRenderError"));
    }
  }, [image, settings, t]);

  function update<K extends keyof EditorSettings>(key: K, value: EditorSettings[K]) {
    setSettings((current) => ({ ...current, [key]: value }));
  }

  function reset() {
    setSettings({
      transparent: true,
      background: "#ffffff",
      opacity: 100,
      rotation: 0,
      scale: 100,
      crop: 0,
      feather: 0,
      edge: 0,
    });
  }

  function download() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) {
        setError(t("editorExportError"));
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const baseName = originalName.replace(/\.[^/.]+$/, "") || "image";
      link.href = url;
      link.download = `${baseName}-nobe.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    }, "image/png");
  }

  return (
    <div className="fixed inset-x-0 bottom-2 top-16 z-[90] flex items-center justify-center bg-transparent p-2 sm:bottom-4 sm:top-28 sm:p-4" role="dialog" aria-modal="true" aria-label={t("editImage")}>
      <div className="flex h-full max-h-full w-full max-w-5xl flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl">
        <header className="flex shrink-0 items-center justify-between gap-2 border-b px-3 py-2 sm:px-4 sm:py-3">
          <div className="flex items-center gap-2"><h2 className="font-semibold">{t("editImage")}</h2>{originalSrc && <button type="button" onClick={() => setShowOriginal((value) => !value)} className="rounded-md border px-3 py-1.5 text-xs hover:bg-muted">{showOriginal ? t("showResult") : t("compareOriginal")}</button>}</div>
          <button type="button" onClick={onClose} className="rounded-md border px-3 py-1.5 text-sm hover:bg-muted">{t("close")}</button>
        </header>

        <div className="grid min-h-0 flex-1 gap-3 overflow-y-auto p-3 sm:gap-4 sm:p-4 md:grid-cols-[minmax(0,1fr)_280px]">
          <div className="flex min-h-[200px] items-center justify-center overflow-auto rounded-xl border bg-[linear-gradient(45deg,#e5e7eb_25%,transparent_25%),linear-gradient(-45deg,#e5e7eb_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#e5e7eb_75%),linear-gradient(-45deg,transparent_75%,#e5e7eb_75%)] bg-[length:20px_20px] bg-[position:0_0,0_10px,10px_-10px,-10px_0px] p-3 dark:bg-muted">
            {loading ? <p className="text-sm text-muted-foreground">{t("loading")}</p> : (
              <>
                {showOriginal && originalSrc && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={originalSrc} alt={t("original")} className="max-h-[30dvh] max-w-full object-contain shadow-sm sm:max-h-[50dvh] md:max-h-[62vh]" />
                )}
                <canvas ref={canvasRef} className="max-h-[40dvh] max-w-full object-contain shadow-sm sm:max-h-[50dvh] lg:max-h-[58dvh]" style={{ display: showOriginal && originalSrc ? "none" : "block" }} />
              </>
            )}
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="nobe-opacity" className="text-sm font-medium">{t("opacity")}</label>
                <span className="text-xs text-muted-foreground">{settings.opacity}%</span>
              </div>
              <input id="nobe-opacity" type="range" min="10" max="100" step="5" value={settings.opacity} onChange={(event) => update("opacity", Number(event.target.value))} className="w-full" />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">{t("background")}</label>
              <div className="grid grid-cols-4 gap-2">
                {[{ label: t("transparentBackground"), value: "transparent" }, { label: t("whiteBackground"), value: "#ffffff" }, { label: t("blackBackground"), value: "#000000" }, { label: t("grayBackground"), value: "#808080" }].map((preset) => {
                  const active = preset.value === "transparent" ? settings.transparent : !settings.transparent && settings.background === preset.value;
                  return <button key={preset.value} type="button" onClick={() => { if (preset.value === "transparent") update("transparent", true); else { update("transparent", false); update("background", preset.value); } }} className={`rounded-md border px-2 py-2 text-[11px] ${active ? "border-primary ring-1 ring-primary" : "hover:bg-muted"}`}>{preset.label}</button>;
                })}
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={settings.transparent} onChange={(event) => update("transparent", event.target.checked)} />
                {t("transparentBackground")}
              </label>
              {!settings.transparent && (
                <input aria-label={t("background")} type="color" value={settings.background} onChange={(event) => update("background", event.target.value)} className="h-10 w-full rounded-md border bg-background p-1" />
              )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">{t("rotation")}: {settings.rotation}°</label>
              <div className="grid grid-cols-4 gap-1">
                {[0, 90, 180, 270].map((value) => (
                  <button key={value} type="button" onClick={() => update("rotation", value)} className={`rounded-md border px-2 py-2 text-xs ${settings.rotation === value ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>{value}°</button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm"><label htmlFor="nobe-scale" className="font-medium">{t("scale")}</label><span className="text-muted-foreground">{settings.scale}%</span></div>
              <input id="nobe-scale" type="range" min="50" max="150" step="5" value={settings.scale} onChange={(event) => update("scale", Number(event.target.value))} className="w-full" />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm"><label htmlFor="nobe-crop" className="font-medium">{t("crop")}</label><span className="text-muted-foreground">{settings.crop}%</span></div>
              <input id="nobe-crop" type="range" min="0" max="30" step="1" value={settings.crop} onChange={(event) => update("crop", Number(event.target.value))} className="w-full" />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm"><label htmlFor="nobe-edge" className="font-medium">{t("edgeAdjust")}</label><span className="text-muted-foreground">{settings.edge > 0 ? "+" : ""}{settings.edge}px</span></div>
              <input id="nobe-edge" type="range" min="-10" max="10" step="1" value={settings.edge} onChange={(event) => update("edge", Number(event.target.value))} className="w-full" />
              <p className="text-xs text-muted-foreground">{t("edgeAdjustHint")}</p>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm"><label htmlFor="nobe-feather" className="font-medium">{t("edgeFeather")}</label><span className="text-muted-foreground">{settings.feather}px</span></div>
              <input id="nobe-feather" type="range" min="0" max="10" step="1" value={settings.feather} onChange={(event) => update("feather", Number(event.target.value))} className="w-full" />
            </div>
          </div>
        </div>

        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t px-3 py-2 sm:px-4 sm:py-3">
          <button type="button" onClick={reset} className="rounded-md border px-4 py-2 text-sm hover:bg-muted">{t("reset")}</button>
          <button type="button" onClick={download} disabled={loading || !!error} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50">{t("exportPng")}</button>
        </footer>
      </div>
    </div>
  );
}
