"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownToLine, ArrowLeft, Check, ChevronDown, Clock3, ImagePlus, Languages, LogOut, Menu, MousePointer2, RotateCcw, Sparkles, Upload, WandSparkles, X } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useLocale, type Locale } from "@/components/locale-provider";

type Job = { id: string; originalName: string; status: string; createdAt: string };
type Props = { user: { name: string; email: string; credits: number; jobs: Job[] } };

export function Workspace({ user }: Props) {
  const { locale, setLocale, t } = useLocale();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"remove" | "history">("remove");
  const [credits, setCredits] = useState(user.credits);
  const languages: { id: Locale; label: string }[] = [{id:"zh-CN",label:"简体中文"},{id:"en",label:"English"},{id:"ja",label:"日本語"}];

  function selectFile(next?: File) {
    if (!next) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(next.type)) { setError(t.invalid); return; }
    if (next.size > 20 * 1024 * 1024) { setError(t.tooLarge); return; }
    setError(""); setResult(""); setFile(next);
    setPreview(URL.createObjectURL(next));
    setActiveTab("remove");
  }

  async function processImage() {
    if (!file || busy) return;
    if (credits < 1) { setError(t.noCredits); return; }
    setBusy(true); setError("");
    try {
      const form = new FormData();
      form.append("image", file);
      const response = await fetch("/api/remove-background", { method: "POST", body: form });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || t.failed);
      }
      const blob = await response.blob();
      setResult(URL.createObjectURL(blob));
      setCredits(value => value - 1);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : t.failed);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return <main className="min-h-screen bg-[#f6f6f8] text-[#191820]">
    <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-black/[0.06] bg-white/90 px-4 backdrop-blur-xl sm:px-7">
      <div className="flex items-center gap-3"><Link href="/" className="text-[25px] font-black tracking-[-2px]">nobe<span className="text-violet-600">.</span></Link><span className="hidden h-6 w-px bg-neutral-200 sm:block"/><span className="hidden text-xs font-medium text-neutral-500 sm:block">{t.workspaceTitle}</span></div>
      <div className="flex items-center gap-2 sm:gap-4">
        <div className="rounded-full bg-violet-50 px-3 py-2 text-[11px] font-semibold text-violet-700"><Sparkles size={13} className="mr-1 inline"/> {credits} {t.credits}</div>
        <div className="relative">
          <button onClick={()=>setLangOpen(!langOpen)} className="flex items-center gap-1 rounded-full px-2 py-2 text-xs text-neutral-500 hover:bg-neutral-100"><Languages size={15}/><span className="hidden sm:inline">{languages.find(x=>x.id===locale)?.label}</span><ChevronDown size={12}/></button>
          {langOpen && <div className="absolute right-0 top-10 z-40 w-36 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-xl">{languages.map(item=><button key={item.id} onClick={()=>{setLocale(item.id);setLangOpen(false)}} className="block w-full rounded-lg px-3 py-2 text-left text-xs hover:bg-neutral-50">{item.label}</button>)}</div>}
        </div>
        <button onClick={logout} className="hidden items-center gap-2 rounded-full border border-neutral-200 px-3 py-2 text-xs text-neutral-500 hover:bg-neutral-50 sm:flex"><LogOut size={14}/>{t.logout}</button>
        <button onClick={()=>setMobileMenu(!mobileMenu)} className="rounded-lg p-2 text-neutral-500 sm:hidden"><Menu size={19}/></button>
      </div>
      {mobileMenu && <div className="absolute right-3 top-[60px] z-40 rounded-xl border border-neutral-200 bg-white p-2 shadow-xl sm:hidden"><button onClick={logout} className="flex items-center gap-2 px-4 py-2 text-xs"><LogOut size={14}/>{t.logout}</button></div>}
    </header>

    <div className="mx-auto grid max-w-[1500px] gap-5 px-3 py-5 sm:px-6 sm:py-7 lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="hidden lg:block">
        <div className="sticky top-[92px] rounded-2xl border border-black/[0.05] bg-white p-3 shadow-[0_8px_30px_rgba(20,20,30,0.03)]">
          <p className="px-3 pb-3 pt-2 text-[10px] font-bold tracking-[0.18em] text-neutral-400">{t.tools}</p>
          <button onClick={()=>setActiveTab("remove")} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-xs font-semibold ${activeTab==="remove"?"bg-violet-50 text-violet-700":"text-neutral-500 hover:bg-neutral-50"}`}><WandSparkles size={17}/>{t.backgroundRemoval}</button>
          <button onClick={()=>setActiveTab("history")} className={`mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-xs font-semibold ${activeTab==="history"?"bg-violet-50 text-violet-700":"text-neutral-500 hover:bg-neutral-50"}`}><Clock3 size={17}/>{t.history}</button>
          <div className="mt-6 rounded-xl bg-[#f8f7fb] p-4"><div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-white text-violet-600"><Sparkles size={16}/></div><p className="text-xs font-semibold">{t.hello}, {user.name}</p><p className="mt-1 break-all text-[10px] text-neutral-400">{user.email}</p></div>
          <Link href="/account" className="mt-3 block rounded-xl px-3 py-3 text-xs text-neutral-500 hover:bg-neutral-50">{t.accountSettings} →</Link>
        </div>
      </aside>

      <section className="min-w-0">
        <div className="mb-5 flex items-end justify-between gap-3"><div><p className="mb-2 text-[10px] font-bold tracking-[0.2em] text-violet-600">NOBE STUDIO</p><h1 className="text-[25px] font-semibold tracking-[-1px] sm:text-[30px]">{activeTab==="remove"?t.editorTitle:t.history}</h1><p className="mt-2 text-xs leading-5 text-neutral-500">{activeTab==="remove"?t.editorSubtitle:t.historySubtitle}</p></div><div className="hidden rounded-full border border-neutral-200 bg-white px-3 py-2 text-[11px] text-neutral-500 sm:block">{t.hi}, {user.name}</div></div>
        <div className="mb-4 flex gap-2 lg:hidden"><button onClick={()=>setActiveTab("remove")} className={`rounded-full px-4 py-2 text-xs font-semibold ${activeTab==="remove"?"bg-[#201d2b] text-white":"border border-neutral-200 bg-white text-neutral-500"}`}>{t.backgroundRemoval}</button><button onClick={()=>setActiveTab("history")} className={`rounded-full px-4 py-2 text-xs font-semibold ${activeTab==="history"?"bg-[#201d2b] text-white":"border border-neutral-200 bg-white text-neutral-500"}`}>{t.history}</button></div>

        {activeTab==="remove" ? <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
          <div className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-[0_8px_30px_rgba(20,20,30,0.03)]">
            <div className="flex h-12 items-center justify-between border-b border-neutral-100 px-4"><span className="text-xs font-semibold">{t.canvas}</span><span className="text-[10px] text-neutral-400">{t.supportedFormats}</span></div>
            <div onDragOver={e=>{e.preventDefault();setDragging(true)}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);selectFile(e.dataTransfer.files?.[0])}} onClick={()=>!file&&inputRef.current?.click()} className={`relative m-3 flex min-h-[390px] items-center justify-center overflow-hidden rounded-xl border border-dashed p-4 transition sm:min-h-[520px] ${dragging?"border-violet-400 bg-violet-50":file?"border-neutral-100 bg-[#f7f7f9]":"cursor-pointer border-neutral-300 bg-[#fafafd] hover:border-violet-300 hover:bg-violet-50/30"}`}>
              <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={e=>selectFile(e.target.files?.[0])}/>
              {result ? <div className="grid w-full gap-3"><div className="flex items-center justify-center gap-2 text-xs font-semibold text-emerald-700"><Check size={15}/>{t.completed}</div><div className="rounded-xl bg-[linear-gradient(45deg,#e8e8e8_25%,transparent_25%),linear-gradient(-45deg,#e8e8e8_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#e8e8e8_75%),linear-gradient(-45deg,transparent_75%,#e8e8e8_75%)] bg-[length:20px_20px] bg-[position:0_0,0_10px,10px_-10px,-10px_0px] p-4"><img src={result} alt="Transparent result" className="mx-auto max-h-[440px] max-w-full object-contain"/></div></div> : preview ? <div className="grid w-full justify-items-center gap-3"><img src={preview} alt="Original image preview" className="max-h-[460px] max-w-full rounded-lg object-contain"/><span className="rounded-full bg-white px-3 py-1.5 text-[10px] text-neutral-500 shadow-sm">{t.originalImage}</span></div> : <div className="max-w-[320px] text-center"><div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-[22px] bg-white text-violet-600 shadow-[0_8px_28px_rgba(20,20,30,0.07)]"><ImagePlus size={27}/></div><h3 className="text-[15px] font-semibold">{t.dropImage}</h3><p className="mt-2 text-xs leading-6 text-neutral-400">{t.dropHint}</p><button onClick={e=>{e.stopPropagation();inputRef.current?.click()}} className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#201d2b] px-5 py-3 text-xs font-semibold text-white hover:bg-violet-700"><Upload size={14}/>{t.chooseFile}</button><p className="mt-4 text-[10px] text-neutral-400">{t.formatLimit}</p></div>}
            </div>
            {file && <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-4"><span className="max-w-[70%] truncate text-[11px] text-neutral-500">{file.name}</span><button onClick={()=>{setFile(null);setPreview("");setResult("");setError("")}} className="inline-flex items-center gap-1 text-[11px] text-neutral-400 hover:text-neutral-700"><RotateCcw size={13}/>{t.replaceImage}</button></div>}
          </div>
          <aside className="h-fit rounded-2xl border border-black/[0.06] bg-white p-5 shadow-[0_8px_30px_rgba(20,20,30,0.03)]">
            <p className="text-[10px] font-bold tracking-[0.18em] text-violet-600">{t.editTools}</p><h2 className="mt-2 text-base font-semibold">{t.backgroundRemoval}</h2><p className="mt-2 text-xs leading-6 text-neutral-500">{t.removeDescription}</p>
            <div className="mt-5 rounded-xl bg-[#f8f7fb] p-4"><div className="flex items-center justify-between text-xs"><span className="font-medium text-neutral-600">{t.costPerImage}</span><span className="font-semibold text-violet-700">1 {t.credits}</span></div><div className="mt-3 flex items-center justify-between text-[11px] text-neutral-400"><span>{t.availableCredits}</span><span>{credits}</span></div></div>
            {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-[11px] leading-5 text-red-600">{error}</p>}
            {result ? <a href={result} download="nobe-transparent.png" className="mt-5 flex h-12 items-center justify-center gap-2 rounded-xl bg-violet-600 text-xs font-semibold text-white hover:bg-violet-700"><ArrowDownToLine size={16}/>{t.downloadPng}</a> : <button onClick={processImage} disabled={!file||busy} className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#201d2b] text-xs font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40">{busy?<><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"/>{t.processing}</>:<><WandSparkles size={16}/>{t.startRemoval}</>}</button>}
            <p className="mt-3 text-center text-[10px] leading-5 text-neutral-400">{t.creditNotice}</p>
            <div className="mt-6 border-t border-neutral-100 pt-5"><p className="text-xs font-semibold">{t.workflow}</p><div className="mt-3 grid gap-3 text-[11px] text-neutral-500"><span className="flex items-center gap-2"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-50 text-[10px] text-violet-700">1</span>{t.workflowOne}</span><span className="flex items-center gap-2"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-50 text-[10px] text-violet-700">2</span>{t.workflowTwo}</span><span className="flex items-center gap-2"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-50 text-[10px] text-violet-700">3</span>{t.workflowThree}</span></div></div>
          </aside>
        </div> : <div className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-[0_8px_30px_rgba(20,20,30,0.03)] sm:p-7"><div className="mb-5 flex items-center gap-2"><Clock3 size={17} className="text-violet-600"/><h2 className="text-sm font-semibold">{t.recentJobs}</h2></div>{user.jobs.length ? <div className="divide-y divide-neutral-100">{user.jobs.map(job=><div key={job.id} className="flex items-center justify-between gap-3 py-4"><div className="flex min-w-0 items-center gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600"><MousePointer2 size={17}/></div><div className="min-w-0"><p className="truncate text-xs font-semibold">{job.originalName}</p><p className="mt-1 text-[10px] text-neutral-400">{new Date(job.createdAt).toLocaleString(locale==="zh-CN"?"zh-CN":locale)}</p></div></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] text-emerald-700">{job.status}</span></div>)}</div>:<div className="py-16 text-center"><Clock3 size={28} className="mx-auto text-neutral-300"/><p className="mt-3 text-xs text-neutral-400">{t.emptyHistory}</p><button onClick={()=>setActiveTab("remove")} className="mt-4 text-xs font-semibold text-violet-700">{t.backToEditor}</button></div>}</div>}
      </section>
    </div>
    <footer className="px-6 pb-6 text-center text-[10px] text-neutral-400">© {new Date().getFullYear()} Nobe Studio</footer>
  </main>;
}
