"use client";

import { useLanguage } from "@/components/language-provider";

import { useEffect, useRef, useState, type PointerEvent } from "react";

type Props = { sourceFile: File | null; onMaskChange: (file: File | null) => void };
type Point = { x: number; y: number };

export default function NanoMaskEditor({ sourceFile, onMaskChange }: Props) {
  const { t } = useLanguage();
  const imageCanvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<Point | null>(null);
  const [brushSize, setBrushSize] = useState(36);
  const [tool, setTool] = useState<"paint" | "erase">("paint");
  const [ready, setReady] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    setReady(false);
    onMaskChange(null);
    if (!sourceFile) return;
    const objectUrl = URL.createObjectURL(sourceFile);
    const image = new Image();
    image.onload = () => {
      const imageCanvas = imageCanvasRef.current;
      const overlay = overlayCanvasRef.current;
      const mask = maskCanvasRef.current;
      if (!imageCanvas || !overlay || !mask) return;
      imageCanvas.width = overlay.width = mask.width = image.naturalWidth;
      imageCanvas.height = overlay.height = mask.height = image.naturalHeight;
      const imageContext = imageCanvas.getContext("2d");
      const maskContext = mask.getContext("2d");
      if (!imageContext || !maskContext) return;
      imageContext.drawImage(image, 0, 0);
      maskContext.fillStyle = "#000";
      maskContext.fillRect(0, 0, mask.width, mask.height);
      setReady(true);
      URL.revokeObjectURL(objectUrl);
    };
    image.onerror = () => { setReady(false); URL.revokeObjectURL(objectUrl); };
    image.src = objectUrl;
    return () => URL.revokeObjectURL(objectUrl);
  }, [sourceFile, onMaskChange]);

  const getPoint = (event: PointerEvent<HTMLCanvasElement>): Point | null => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * canvas.width / rect.width, y: (event.clientY - rect.top) * canvas.height / rect.height };
  };

  const draw = (event: PointerEvent<HTMLCanvasElement>) => {
    const point = getPoint(event);
    const overlay = overlayCanvasRef.current;
    const mask = maskCanvasRef.current;
    if (!point || !overlay || !mask) return;
    const overlayContext = overlay.getContext("2d");
    const maskContext = mask.getContext("2d");
    if (!overlayContext || !maskContext) return;
    const previous = lastPointRef.current;
    if (previous) {
      overlayContext.beginPath();
      overlayContext.moveTo(previous.x, previous.y);
      overlayContext.lineTo(point.x, point.y);
      overlayContext.lineCap = maskContext.lineCap = "round";
      overlayContext.lineJoin = maskContext.lineJoin = "round";
      overlayContext.lineWidth = maskContext.lineWidth = brushSize;
      overlayContext.globalCompositeOperation = tool === "paint" ? "source-over" : "destination-out";
      overlayContext.strokeStyle = "rgba(255,255,255,.72)";
      overlayContext.stroke();
      maskContext.strokeStyle = tool === "paint" ? "#fff" : "#000";
      maskContext.stroke();
    } else {
      overlayContext.beginPath();
      overlayContext.arc(point.x, point.y, brushSize / 2, 0, Math.PI * 2);
      overlayContext.fillStyle = "rgba(255,255,255,.72)";
      overlayContext.fill();
      maskContext.beginPath();
      maskContext.arc(point.x, point.y, brushSize / 2, 0, Math.PI * 2);
      maskContext.fillStyle = tool === "paint" ? "#fff" : "#000";
      maskContext.fill();
    }
    lastPointRef.current = point;
  };

  const finish = () => {
    drawingRef.current = false;
    lastPointRef.current = null;
    const mask = maskCanvasRef.current;
    if (!mask) return;
    mask.toBlob((blob) => {
      if (blob) onMaskChange(new File([blob], "nobe-mask.png", { type: "image/png" }));
    }, "image/png");
  };

  const reset = () => {
    const overlay = overlayCanvasRef.current;
    const mask = maskCanvasRef.current;
    if (!overlay || !mask) return;
    overlay.getContext("2d")?.clearRect(0, 0, overlay.width, overlay.height);
    const context = mask.getContext("2d");
    if (!context) return;
    context.fillStyle = "#000";
    context.fillRect(0, 0, mask.width, mask.height);
    onMaskChange(null);
  };

  if (!sourceFile) return <p className="text-xs text-muted-foreground">{t("maskUploadHint")}</p>;

  return <div className="space-y-3 rounded-xl border bg-muted/20 p-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><p className="text-sm font-medium">{t("maskTitle")}</p><p className="text-xs text-muted-foreground">{t("maskDescription")}</p></div>
      <div className="flex gap-2">
        <button type="button" onClick={() => setTool("paint")} className={`rounded-lg border px-3 py-1.5 text-xs ${tool === "paint" ? "border-primary bg-primary/10" : "bg-background"}`}>{t("brush")}</button>
        <button type="button" onClick={() => setTool("erase")} className={`rounded-lg border px-3 py-1.5 text-xs ${tool === "erase" ? "border-primary bg-primary/10" : "bg-background"}`}>{t("eraser")}</button>
        <button type="button" onClick={() => setConfirmClear(true)} className="rounded-lg border bg-background px-3 py-1.5 text-xs">{t("clear")}</button>
      </div>
    </div>
    <label className="flex items-center gap-3 text-xs text-muted-foreground">{t("brushSize")} <input type="range" min="4" max="180" value={brushSize} onChange={e => setBrushSize(Number(e.target.value))} className="flex-1" /> <span className="w-8 text-right tabular-nums">{brushSize}</span></label>
    <div className="overflow-auto rounded-lg border bg-[linear-gradient(45deg,#ddd_25%,transparent_25%),linear-gradient(-45deg,#ddd_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#ddd_75%),linear-gradient(-45deg,transparent_75%,#ddd_75%)] bg-[length:20px_20px] bg-[position:0_0,0_10px,10px_-10px,-10px_0]">
      <div className="relative mx-auto w-fit max-w-full">
        <canvas ref={imageCanvasRef} className="block max-h-[360px] max-w-full object-contain" />
        <canvas ref={overlayCanvasRef} onPointerDown={e => { if (!ready) return; drawingRef.current = true; e.currentTarget.setPointerCapture(e.pointerId); draw(e); }} onPointerMove={e => { if (drawingRef.current) draw(e); }} onPointerUp={finish} onPointerCancel={finish} style={{ cursor: tool === "paint" ? `url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2732%27 height=%2732%27 viewBox=%270 0 32 32%27%3E%3Cpath d=%27M5 23 20 8l5 5L10 28H5z%27 fill=%27%23f5c542%27 stroke=%27%23111%27 stroke-width=%271.8%27/%3E%3C/svg%3E") 5 27, crosshair` : `url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2732%27 height=%2732%27 viewBox=%270 0 32 32%27%3E%3Cpath d=%27m4 18 11-12a3 3 0 0 1 4 0l9 9a3 3 0 0 1 0 4l-8 8H11z%27 fill=%27%23f4a7b9%27 stroke=%27%23111%27 stroke-width=%271.8%27/%3E%3C/svg%3E") 8 24, crosshair` }} className="absolute inset-0 block h-full w-full touch-none" />
      </div>
    </div>
    <canvas ref={maskCanvasRef} className="hidden" />
    {confirmClear && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setConfirmClear(false); }}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="nano-mask-clear-title" aria-describedby="nano-mask-clear-description" className="w-full max-w-sm rounded-2xl border bg-background p-5 shadow-2xl">
        <h3 id="nano-mask-clear-title" className="text-base font-semibold">{t("confirmClearMask")}</h3>
        <p id="nano-mask-clear-description" className="mt-2 text-sm text-muted-foreground">{t("clearMaskWarning")}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setConfirmClear(false)} className="rounded-lg border px-4 py-2 text-sm">{t("cancel")}</button>
          <button type="button" onClick={() => { reset(); setConfirmClear(false); }} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700">{t("confirm")}</button>
        </div>
      </div>
    </div>}
  </div>;
}
