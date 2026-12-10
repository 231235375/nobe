"use client";

import { useRef, useState } from "react";
import { UploadCloud, Image as ImageIcon, ShieldCheck, Sparkles } from "lucide-react";

export default function Home() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

  function chooseFile(next?: File) {
    if (!next) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(next.type)) {
      setError("请上传 PNG、JPG 或 WebP 图片。"); return;
    }
    if (next.size > 20 * 1024 * 1024) { setError("图片不能超过 20MB。"); return; }
    setError(""); setResult(""); setFile(next);
    setPreview(URL.createObjectURL(next));
  }
  async function removeBackground() {
    if (!file) return;
    setBusy(true); setError("");
    try {
      const body = new FormData(); body.append("image", file);
      const response = await fetch("/api/remove-background", { method: "POST", body });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "处理失败，请稍后重试。");
      }
      const blob = await response.blob();
      setResult(URL.createObjectURL(blob));
    } catch (e) { setError(e instanceof Error ? e.message : "处理失败"); }
    finally { setBusy(false); }
  }

  return <main className="min-h-screen">
    <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
      <a href="/" className="text-2xl font-black tracking-tight">nobe<span className="text-violet-600">.</span></a>
      <nav className="flex items-center gap-5 text-sm text-neutral-600"><a href="#how">使用说明</a><a href="/login">登录</a><a href="/register" className="rounded-full bg-neutral-900 px-4 py-2 text-white">免费注册</a></nav>
    </header>
    <section className="mx-auto max-w-5xl px-6 pb-20 pt-16 text-center">
      <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-violet-50 px-4 py-2 text-sm text-violet-700"><Sparkles size={16}/> 简洁、清晰、专业的在线抠图</div>
      <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">让主体清晰呈现，<br/><span className="text-violet-600">背景一键消失。</span></h1>
      <p className="mx-auto mt-6 max-w-xl text-base leading-7 text-neutral-500">上传图片，自动移除背景。保留原始主体质感，快速获得透明背景图片。</p>
      <div className="mx-auto mt-12 max-w-3xl rounded-3xl border border-neutral-200 bg-white p-4 shadow-xl shadow-neutral-100">
        <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={e=>chooseFile(e.target.files?.[0])}/>
        <div onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();chooseFile(e.dataTransfer.files?.[0]);}} onClick={()=>inputRef.current?.click()} className="flex min-h-72 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-neutral-200 bg-neutral-50 px-6 py-10 hover:border-violet-400 hover:bg-violet-50/30">
          {preview ? <img src={preview} alt="图片预览" className="max-h-64 max-w-full rounded-xl object-contain"/> : <><div className="mb-5 rounded-2xl bg-white p-4 shadow-sm"><UploadCloud size={34} className="text-violet-600"/></div><p className="text-lg font-semibold">拖放图片到这里</p><p className="mt-2 text-sm text-neutral-500">或点击选择图片 · PNG、JPG、WebP · 最大 20MB</p></>}
        </div>
        {file && <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-neutral-50 px-4 py-3 text-left text-sm"><span className="flex min-w-0 items-center gap-2 truncate"><ImageIcon size={17}/>{file.name}</span><button onClick={()=>{setFile(null);setPreview("");setResult("");}} className="text-neutral-500">移除</button></div>}
        <button disabled={!file || busy} onClick={removeBackground} className="mt-4 w-full rounded-xl bg-neutral-900 px-6 py-4 font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40">{busy ? "正在处理…" : "立即移除背景"}</button>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        {result && <div className="mt-6 rounded-2xl border p-4"><p className="mb-3 font-semibold">处理完成</p><div className="rounded-xl bg-[linear-gradient(45deg,#eee_25%,transparent_25%),linear-gradient(-45deg,#eee_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#eee_75%),linear-gradient(-45deg,transparent_75%,#eee_75%)] bg-[length:20px_20px] bg-[position:0_0,0_10px,10px_-10px,-10px_0px] p-3"><img src={result} alt="抠图结果" className="mx-auto max-h-96 object-contain"/></div><a href={result} download="nobe-transparent.png" className="mt-4 inline-flex rounded-xl bg-violet-600 px-6 py-3 font-semibold text-white">下载透明 PNG</a></div>}
      </div>
      <div className="mt-8 flex flex-wrap justify-center gap-6 text-sm text-neutral-500"><span className="flex items-center gap-2"><ShieldCheck size={17}/> 图片安全处理</span><span className="flex items-center gap-2"><ImageIcon size={17}/> 保留原图主体</span><span className="flex items-center gap-2"><Sparkles size={17}/> 操作简单快捷</span></div>
    </section>
    <section id="how" className="border-t border-neutral-100 bg-neutral-50 px-6 py-16 text-center"><h2 className="text-2xl font-bold">三步完成抠图</h2><p className="mt-3 text-neutral-500">上传图片 · 自动处理 · 下载透明背景</p></section>
    <footer className="py-8 text-center text-xs text-neutral-400">© {new Date().getFullYear()} Nobe. All rights reserved.</footer>
  </main>;
}
