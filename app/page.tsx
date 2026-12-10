"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight, Check, ChevronDown, Image as ImageIcon, Languages, LockKeyhole, Menu, MousePointer2, Sparkles, UploadCloud, WandSparkles, X } from "lucide-react";
import { useLocale, type Locale } from "@/components/locale-provider";

export default function Home() {
  const { locale, setLocale, t } = useLocale();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [languageOpen, setLanguageOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const languages: { id: Locale; label: string }[] = [
    { id: "zh-CN", label: "简体中文" }, { id: "en", label: "English" }, { id: "ja", label: "日本語" },
  ];

  function chooseFile(next?: File) {
    if (!next) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(next.type)) { setError(t.invalid); return; }
    if (next.size > 20 * 1024 * 1024) { setError(t.tooLarge); return; }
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
        throw new Error(data.error || t.failed);
      }
      const blob = await response.blob();
      setResult(URL.createObjectURL(blob));
    } catch (e) { setError(e instanceof Error ? e.message : t.failed); }
    finally { setBusy(false); }
  }

  return <main className="min-h-screen overflow-hidden bg-white text-[#171717]">
    <header className="relative z-20 mx-auto flex h-[82px] max-w-[1240px] items-center justify-between px-5 sm:px-8">
      <Link href="/" className="flex items-center gap-2 text-[27px] font-black tracking-[-2px]">nobe<span className="text-violet-600">.</span></Link>
      <nav className="hidden items-center gap-9 text-[13px] font-medium text-neutral-600 md:flex">
        <a href="#features" className="transition hover:text-black">{t.navFeatures}</a>
        <a href="#how" className="transition hover:text-black">{t.navHow}</a>
      </nav>
      <div className="hidden items-center gap-5 md:flex">
        <div className="relative">
          <button onClick={() => setLanguageOpen(!languageOpen)} className="flex items-center gap-2 rounded-full px-3 py-2 text-[13px] text-neutral-600 transition hover:bg-neutral-100" aria-label="Select language">
            <Languages size={16}/>{languages.find(x => x.id === locale)?.label}<ChevronDown size={14}/>
          </button>
          {languageOpen && <div className="absolute right-0 top-12 w-40 overflow-hidden rounded-2xl border border-neutral-200 bg-white p-1.5 shadow-xl">
            {languages.map(item => <button key={item.id} onClick={() => { setLocale(item.id); setLanguageOpen(false); }} className={`block w-full rounded-xl px-3 py-2.5 text-left text-sm transition hover:bg-neutral-50 ${locale === item.id ? "font-semibold text-violet-700" : "text-neutral-600"}`}>{item.label}{locale === item.id ? " ✓" : ""}</button>)}
          </div>}
        </div>
        <Link href="/login" className="text-[13px] font-medium text-neutral-700 hover:text-violet-700">{t.navLogin}</Link>
        <Link href="/register" className="rounded-full bg-[#171717] px-5 py-3 text-[13px] font-semibold text-white transition hover:bg-violet-700">{t.navSignup}</Link>
      </div>
      <button className="rounded-xl p-2 md:hidden" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Open menu">{mobileOpen ? <X/> : <Menu/>}</button>
      {mobileOpen && <div className="absolute left-4 right-4 top-[72px] rounded-2xl border border-neutral-200 bg-white p-4 shadow-xl md:hidden">
        <div className="flex flex-col gap-4 text-sm"><a href="#features" onClick={() => setMobileOpen(false)}>{t.navFeatures}</a><a href="#how" onClick={() => setMobileOpen(false)}>{t.navHow}</a>
          <div className="flex gap-2">{languages.map(item => <button key={item.id} onClick={() => setLocale(item.id)} className={`rounded-full border px-3 py-2 text-xs ${locale === item.id ? "border-violet-300 bg-violet-50 text-violet-700" : "border-neutral-200"}`}>{item.label}</button>)}</div>
          <div className="flex gap-3"><Link href="/login" className="py-2">{t.navLogin}</Link><Link href="/register" className="rounded-full bg-black px-4 py-2 text-white">{t.navSignup}</Link></div>
        </div>
      </div>}
    </header>

    <section className="relative px-5 pb-24 pt-16 sm:px-8 sm:pt-24">
      <div className="pointer-events-none absolute left-1/2 top-0 h-[560px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(124,94,246,0.10),transparent_66%)]"/>
      <div className="relative mx-auto max-w-[950px] text-center">
        <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-white/80 px-4 py-2 text-[12px] font-medium tracking-wide text-violet-700 shadow-sm"><Sparkles size={14}/>{t.badge}</div>
        <h1 className="text-[42px] font-semibold leading-[1.12] tracking-[-2.8px] sm:text-[64px] sm:leading-[1.12] sm:tracking-[-4px]">{t.titleA}<br/><span className="bg-gradient-to-r from-violet-700 via-violet-600 to-fuchsia-500 bg-clip-text text-transparent">{t.titleB}</span></h1>
        <p className="mx-auto mt-7 max-w-[650px] text-[15px] leading-8 text-neutral-500 sm:text-[16px]">{t.subtitle}</p>

        <div className="mx-auto mt-12 max-w-[850px] rounded-[28px] border border-neutral-200/90 bg-white p-3 shadow-[0_28px_90px_rgba(24,24,27,0.09)] sm:mt-14 sm:rounded-[34px] sm:p-4">
          <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={e=>chooseFile(e.target.files?.[0])}/>
          <div onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();chooseFile(e.dataTransfer.files?.[0]);}} onClick={()=>inputRef.current?.click()} className="group relative flex min-h-[280px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-[22px] border border-dashed border-neutral-300 bg-[#fafafa] px-5 py-10 transition hover:border-violet-300 hover:bg-violet-50/30 sm:min-h-[330px] sm:rounded-[27px]">
            {preview ? <img src={preview} alt="Image preview" className="max-h-[290px] max-w-full rounded-xl object-contain"/> : <>
              <div className="mb-6 flex h-[68px] w-[68px] items-center justify-center rounded-[22px] bg-white text-violet-600 shadow-[0_8px_30px_rgba(30,30,30,0.08)] transition group-hover:-translate-y-1"><UploadCloud size={29} strokeWidth={1.7}/></div>
              <p className="text-[17px] font-semibold tracking-tight sm:text-[19px]">{t.uploadTitle}</p>
              <p className="mt-2 text-[13px] text-neutral-400">{t.uploadHint}</p>
              <span className="mt-6 rounded-full bg-[#171717] px-6 py-3 text-[13px] font-semibold text-white transition group-hover:bg-violet-700">{t.browse}</span>
              <span className="mt-4 text-[11px] tracking-wide text-neutral-400">{t.formats}</span>
            </>}
          </div>
          {file && <div className="flex flex-wrap items-center justify-between gap-3 px-2 py-4 text-left text-sm"><span className="flex min-w-0 items-center gap-2 truncate text-neutral-600"><ImageIcon size={17}/>{file.name}</span><button onClick={()=>{setFile(null);setPreview("");setResult("");}} className="text-xs text-neutral-400 hover:text-neutral-800">{t.removeFile}</button></div>}
          <button disabled={!file || busy} onClick={removeBackground} className="mt-3 flex w-full items-center justify-center gap-2 rounded-[17px] bg-[#171717] px-6 py-[17px] text-[14px] font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40">{busy ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"/>{t.processing}</> : <><WandSparkles size={17}/>{t.remove}<ArrowRight size={16}/></>}</button>
          {error && <p className="px-3 pt-3 text-sm text-red-600">{error}</p>}
          {result && <div className="mt-5 rounded-2xl border border-neutral-200 p-4"><p className="mb-3 text-sm font-semibold">{t.processingDone}</p><div className="rounded-xl bg-[linear-gradient(45deg,#eee_25%,transparent_25%),linear-gradient(-45deg,#eee_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#eee_75%),linear-gradient(-45deg,transparent_75%,#eee_75%)] bg-[length:20px_20px] bg-[position:0_0,0_10px,10px_-10px,-10px_0px] p-3"><img src={result} alt="Background removed result" className="mx-auto max-h-96 object-contain"/></div><a href={result} download="nobe-transparent.png" className="mt-4 inline-flex items-center gap-2 rounded-full bg-violet-600 px-6 py-3 text-sm font-semibold text-white">{t.download}<ArrowDown size={15}/></a></div>}
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[12px] text-neutral-500"><span className="flex items-center gap-2"><Check size={15} className="text-violet-600"/>{t.feature1}</span><span className="flex items-center gap-2"><Check size={15} className="text-violet-600"/>{t.feature2}</span><span className="flex items-center gap-2"><LockKeyhole size={14} className="text-violet-600"/>{t.privacy}</span></div>
      </div>
    </section>

    <section id="features" className="border-y border-neutral-100 bg-[#fafafa] px-5 py-20 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-[1120px]">
        <div className="mx-auto max-w-[650px] text-center"><p className="text-[10px] font-bold tracking-[0.24em] text-violet-600">{t.sectionEyebrow}</p><h2 className="mt-4 text-3xl font-semibold tracking-[-1.5px] sm:text-[42px] sm:tracking-[-2px]">{t.sectionTitle}</h2><p className="mt-5 text-sm leading-7 text-neutral-500 sm:text-[15px]">{t.sectionText}</p></div>
        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {[{icon:<MousePointer2 size={21}/>,title:t.feature1,desc:t.feature1d},{icon:<Sparkles size={21}/>,title:t.feature2,desc:t.feature2d},{icon:<ImageIcon size={21}/>,title:t.feature3,desc:t.feature3d}].map((item,i)=><article key={i} className="rounded-[24px] border border-neutral-200/80 bg-white p-7 sm:p-8"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">{item.icon}</div><h3 className="mt-6 text-[17px] font-semibold">{item.title}</h3><p className="mt-2 text-[13px] leading-6 text-neutral-500">{item.desc}</p></article>)}
        </div>
      </div>
    </section>

    <section id="how" className="px-5 py-20 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-[1120px]"><div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-[10px] font-bold tracking-[0.24em] text-violet-600">SIMPLE BY DESIGN</p><h2 className="mt-4 text-3xl font-semibold tracking-[-1.5px] sm:text-[40px]">{t.navHow}</h2></div><p className="max-w-md text-sm leading-7 text-neutral-500">{t.sectionText}</p></div>
        <div className="grid gap-8 border-t border-neutral-200 pt-8 md:grid-cols-3">
          {[{n:"01",title:t.step1,desc:t.step1d},{n:"02",title:t.step2,desc:t.step2d},{n:"03",title:t.step3,desc:t.step3d}].map((item)=><article key={item.n}><span className="text-[12px] font-semibold tracking-widest text-violet-600">{item.n}</span><h3 className="mt-5 text-xl font-semibold">{item.title}</h3><p className="mt-3 text-sm leading-7 text-neutral-500">{item.desc}</p></article>)}
        </div>
      </div>
    </section>

    <footer className="border-t border-neutral-100 px-5 py-8 sm:px-8"><div className="mx-auto flex max-w-[1240px] flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left"><Link href="/" className="text-xl font-black tracking-[-1.5px]">nobe<span className="text-violet-600">.</span></Link><p className="text-xs text-neutral-400">{t.footer}</p><p className="text-[11px] text-neutral-400">© {new Date().getFullYear()} Nobe. All rights reserved.</p></div></footer>
  </main>;
}
