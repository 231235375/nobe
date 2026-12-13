"use client";

import { useEffect, useRef, useState } from "react";

type Props = { sourceFile: File | null; onMaskChange: (file: File | null) => void };

export default function NanoMaskEditor({ sourceFile, onMaskChange }: Props) {
  const previewRef = useRef<HTMLCanvasElement>(null);
  const maskRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const [brushSize, setBrushSize] = useState(36);
  const [tool, setTool] = useState<"paint" | "erase">("paint");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(false);
    onMaskChange(null);
    if (!sourceFile) return;
    const url = URL.createObjectURL(sourceFile);
    const image = new Image();
    image.onload = () => {
      const preview = previewRef.current;
      const mask = maskRef.current;
      if (!preview || !mask) return;
      preview.width = mask.width = image.naturalWidth;
      preview.height = mask.height = image.naturalHeight;
      const p = preview.getContext("2d");
      const m = mask.getContext("2d");
      if (!p || !m) return;
      p.clearRect(0, 0, preview.width, preview.height);
      p.drawImage(image, 0, 0);
      m.fillStyle = "#000";
      m.fillRect(0, 0, mask.width, mask.height);
      setReady(true);
    };
    image.onerror = () => setReady(false);
    image.src = url;
    return () => URL.revokeObjectURL(url);
  }, [sourceFile, onMaskChange]);

  const point = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = previewRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * canvas.width / rect.width,
      y: (event.clientY - rect.top) * canvas.height / rect.height,
    };
  };

  const stroke = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const pos = point(event);
    const preview = previewRef.current;
    const mask = maskRef.current;
    if (!pos || !preview || !mask) return;
    const p = preview.getContext("2d");
    const m = mask.getContext("2d");
    if (!p || !m) return;
    const color = tool === "paint" ? "#fff" : "#000";
    p.save();
    p.globalCompositeOperation = tool === "paint" ? "source-over" : "destination-out";
    p.strokeStyle = tool === "paint" ? "rgba(255,255,255,.72)" : "#000";
    p.lineWidth = brushSize;
    p.lineCap = "round";
    p.lineJoin = "round";
    m.save();
    m.globalCompositeOperation = "source-over";
    m.strokeStyle = color;
    m.lineWidth = brushSize;
    m.lineCap = "round";
    m.lineJoin = "round";
    if (drawingRef.current) {
      const last = (preview as HTMLCanvasElement & { __lastPoint?: {x:number;y:number} }).__lastPoint;
      if (last) {
        p.beginPath(); p.moveTo(last.x, last.y); p.lineTo(pos.x, pos.y); p.stroke();
        m.beginPath(); m.moveTo(last.x, last.y); m.lineTo(pos.x, pos.y); m.stroke();
      }
    } else {
      p.beginPath(); p.arc(pos.x, pos.y, brushSize / 2, 0, Math.PI * 2); p.fillStyle = "rgba(255,255,255,.72)"; p.fill();
      m.beginPath(); m.arc(pos.x, pos.y, brushSize / 2, 0, Math.PI * 2); m.fillStyle = color; m.fill();
    }
    (preview as HTMLCanvasElement & { __lastPoint?: {x:number;y:number} }).__lastPoint = pos;
    p.restore(); m.restore();
  };

  const finish = () => {
    drawingRef.current = false;
    const preview = previewRef.current;
    const mask = maskRef.current;
    if (!preview || !mask) return;
    delete (preview as HTMLCanvasElement & { __lastPoint?: {x:number;y:number} }).__lastPoint;
    mask.toBlob((blob) => {
      if (blob) onMaskChange(new File([blob], "nobe-mask.png", { type: "image/png" }));
    }, "image/png");
  };

  const reset = () => {
    if (!sourceFile) return;
    const url = URL.createObjectURL(sourceFile);
    const image = new Image();
    image.onload = () => {
      const preview = previewRef.current; const mask = maskRef.current;
      if (!preview || !mask) return;
      const p = preview.getContext("2d"); const m = mask.getContext("2d");
      if (!p || !m) return;
      p.clearRect(0,0,preview.width,preview.height); p.drawImage(image,0,0);
      m.fillStyle="#000"; m.fillRect(0,0,mask.width,mask.height);
      onMaskChange(null); URL.revokeObjectURL(url);
    };
    image.src=url;
  };

  if (!sourceFile) return <p className="text-xs text-muted-foreground">先上传一张图片，即可绘制局部编辑蒙版。</p>;

  return <div className="space-y-3 rounded-xl border bg-muted/20 p-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><p className="text-sm font-medium">蒙版局部编辑</p><p className="text-xs text-muted-foreground">白色笔刷标记需要 AI 修改的区域，黑色区域保持原图。</p></div>
      <div className="flex gap-2">
        <button type="button" onClick={() => setTool("paint")} className={`rounded-lg border px-3 py-1.5 text-xs ${tool==="paint"?"border-primary bg-primary/10":"bg-background"}`}>画笔</button>
        <button type="button" onClick={() => setTool("erase")} className={`rounded-lg border px-3 py-1.5 text-xs ${tool==="erase"?"border-primary bg-primary/10":"bg-background"}`}>橡皮擦</button>
        <button type="button" onClick={reset} className="rounded-lg border bg-background px-3 py-1.5 text-xs">清空</button>
      </div>
    </div>
    <label className="flex items-center gap-3 text-xs text-muted-foreground">笔刷大小 <input type="range" min="4" max="180" value={brushSize} onChange={e=>setBrushSize(Number(e.target.value))} className="flex-1"/> <span className="w-8 text-right tabular-nums">{brushSize}</span></label>
    <div className="overflow-hidden rounded-lg border bg-[linear-gradient(45deg,#ddd_25%,transparent_25%),linear-gradient(-45deg,#ddd_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#ddd_75%),linear-gradient(-45deg,transparent_75%,#ddd_75%)] bg-[length:20px_20px] bg-[position:0_0,0_10px,10px_-10px,-10px_0]">
      <canvas ref={previewRef} onPointerDown={e=>{if(!ready)return; drawingRef.current=true; e.currentTarget.setPointerCapture(e.pointerId); stroke(e);}} onPointerMove={e=>{if(drawingRef.current)stroke(e);}} onPointerUp={finish} onPointerCancel={finish} className="mx-auto block max-h-[360px] max-w-full touch-none object-contain" />
    </div>
    <canvas ref={maskRef} className="hidden" />
    <p className="text-xs text-muted-foreground">{ready ? "蒙版已就绪。提交时会将蒙版安全上传并交给 BananaAPI 进行原生局部重绘。" : "正在载入图片…"}</p>
  </div>;
}
