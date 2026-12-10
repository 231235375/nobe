"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, ChevronDown, Image as ImageIcon, Languages, LockKeyhole, Menu, Sparkles, WandSparkles, X } from "lucide-react";
import { useLocale, type Locale } from "@/components/locale-provider";
import { authClient } from "@/lib/auth-client";

export default function Home() {
  const { locale, setLocale, t } = useLocale();
  const { data: session, isPending } = authClient.useSession();
  const [languageOpen, setLanguageOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const languages: { id: Locale; label: string }[] = [
    { id: "zh-CN", label: "简体中文" }, { id: "en", label: "English" }, { id: "ja", label: "日本語" },
  ];
  const primaryHref = session ? "/workspace" : "/register";
  const primaryLabel = session ? t.workspace : t.navSignup;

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
        {!isPending && (session ? <Link href="/workspace" className="rounded-full bg-[#171717] px-5 py-3 text-[13px] font-semibold text-white transition hover:bg-violet-700">{t.workspace}</Link> : <>
          <Link href="/login" className="text-[13px] font-medium text-neutral-700 hover:text-violet-700">{t.navLogin}</Link>
          <Link href="/register" className="rounded-full bg-[#171717] px-5 py-3 text-[13px] font-semibold text-white transition hover:bg-violet-700">{t.navSignup}</Link>
        </>)}
      </div>
      <button className="rounded-xl p-2 md:hidden" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Open menu">{mobileOpen ? <X/> : <Menu/>}</button>
      {mobileOpen && <div className="absolute left-4 right-4 top-[72px] rounded-2xl border border-neutral-200 bg-white p-4 shadow-xl md:hidden">
        <div className="flex flex-col gap-4 text-sm"><a href="#features" onClick={() => setMobileOpen(false)}>{t.navFeatures}</a><a href="#how" onClick={() => setMobileOpen(false)}>{t.navHow}</a>
          <div className="flex flex-wrap gap-2">{languages.map(item => <button key={item.id} onClick={() => setLocale(item.id)} className={`rounded-full border px-3 py-2 text-xs ${locale === item.id ? "border-violet-300 bg-violet-50 text-violet-700" : "border-neutral-200"}`}>{item.label}</button>)}</div>
          {!isPending && <div className="flex gap-3">{session ? <Link href="/workspace" className="rounded-full bg-black px-4 py-2 text-white">{t.workspace}</Link> : <><Link href="/login" className="py-2">{t.navLogin}</Link><Link href="/register" className="rounded-full bg-black px-4 py-2 text-white">{t.navSignup}</Link></>}</div>}
        </div>
      </div>}
    </header>

    <section className="relative px-5 pb-28 pt-20 sm:px-8 sm:pb-32 sm:pt-28">
      <div className="pointer-events-none absolute left-1/2 top-0 h-[650px] w-[1000px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(124,94,246,0.12),transparent_66%)]"/>
      <div className="relative mx-auto max-w-[980px] text-center">
        <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-white/80 px-4 py-2 text-[12px] font-medium tracking-wide text-violet-700 shadow-sm"><Sparkles size={14}/>{t.badge}</div>
        <h1 className="text-[43px] font-semibold leading-[1.12] tracking-[-2.8px] sm:text-[68px] sm:leading-[1.1] sm:tracking-[-4.5px]">{t.titleA}<br/><span className="bg-gradient-to-r from-violet-700 via-violet-600 to-fuchsia-500 bg-clip-text text-transparent">{t.titleB}</span></h1>
        <p className="mx-auto mt-7 max-w-[660px] text-[15px] leading-8 text-neutral-500 sm:text-[16px]">{t.subtitle}</p>
        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href={primaryHref} className="inline-flex min-w-[190px] items-center justify-center gap-2 rounded-full bg-[#171717] px-7 py-4 text-[14px] font-semibold text-white shadow-lg shadow-violet-900/10 transition hover:-translate-y-0.5 hover:bg-violet-700">{isPending ? t.loading : primaryLabel}<ArrowRight size={17}/></Link>
          {!session && !isPending && <Link href="/login" className="inline-flex items-center justify-center rounded-full border border-neutral-200 bg-white px-7 py-4 text-[14px] font-semibold text-neutral-700 transition hover:border-violet-200 hover:text-violet-700">{t.navLogin}</Link>}
        </div>

        <div className="relative mx-auto mt-20 max-w-[900px] sm:mt-24">
          <div className="absolute -inset-5 rounded-[38px] bg-gradient-to-br from-violet-100/80 via-white to-fuchsia-100/70 blur-2xl"/>
          <div className="relative overflow-hidden rounded-[26px] border border-neutral-200/80 bg-white p-3 shadow-[0_30px_100px_rgba(24,24,27,0.10)] sm:rounded-[32px] sm:p-5">
            <div className="flex items-center justify-between border-b border-neutral-100 px-2 pb-4">
              <div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-violet-500"/><span className="text-[11px] font-semibold tracking-wide text-neutral-500">NOBE STUDIO</span></div>
              <div className="flex items-center gap-2 text-[10px] text-neutral-400"><LockKeyhole size={12}/>{t.privateWorkspace}</div>
            </div>
            <div className="grid gap-3 py-4 sm:grid-cols-[1fr_1.25fr_1fr] sm:gap-4 sm:py-6">
              <div className="flex min-h-[180px] flex-col items-center justify-center rounded-2xl bg-[#f7f6fa] p-5 sm:min-h-[250px]">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-violet-600 shadow-sm"><ImageIcon size={25}/></div>
                <span className="text-xs font-semibold text-neutral-700">{t.workspaceUpload}</span><span className="mt-2 text-[10px] text-neutral-400">{t.workspaceUploadHint}</span>
              </div>
              <div className="relative flex min-h-[180px] items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(ellipse_at_50%_45%,#e9ddff_0%,#f7f3ff_45%,#f9f8fb_75%)] p-5 sm:min-h-[250px]">
                <div className="absolute h-36 w-36 rounded-full bg-white/80 blur-2xl sm:h-48 sm:w-48"/>
                <div className="relative flex h-28 w-28 items-center justify-center rounded-[30px] border border-white/80 bg-white/75 shadow-[0_20px_60px_rgba(91,60,150,0.14)] sm:h-36 sm:w-36"><WandSparkles size={46} strokeWidth={1.2} className="text-violet-600 sm:h-14 sm:w-14"/></div>
                <span className="absolute bottom-4 rounded-full border border-white/80 bg-white/80 px-3 py-1.5 text-[10px] font-medium text-violet-700">{t.aiProcessing}</span>
              </div>
              <div className="flex min-h-[180px] flex-col items-center justify-center rounded-2xl border border-neutral-100 bg-[linear-gradient(45deg,#f0f0f0_25%,transparent_25%),linear-gradient(-45deg,#f0f0f0_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#f0f0f0_75%),linear-gradient(-45deg,transparent_75%,#f0f0f0_75%)] bg-[length:18px_18px] bg-[position:0_0,0_9px,9px_-9px,-9px_0px] p-5 sm:min-h-[250px]">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white/80 text-violet-600 shadow-sm sm:h-24 sm:w-24"><Check size={34}/></div>
                <span className="mt-4 rounded-full bg-white/85 px-3 py-1.5 text-[10px] font-semibold text-neutral-600">{t.transparentResult}</span>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-neutral-100 px-2 pt-4"><span className="text-[10px] text-neutral-400">{t.workspacePreview}</span><span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-violet-600"><Sparkles size={12}/>{t.aiImageStudio}</span></div>
          </div>
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[12px] text-neutral-500"><span className="flex items-center gap-2"><Check size={15} className="text-violet-600"/>{t.feature1}</span><span className="flex items-center gap-2"><Check size={15} className="text-violet-600"/>{t.feature2}</span><span className="flex items-center gap-2"><LockKeyhole size={14} className="text-violet-600"/>{t.privacy}</span></div>
      </div>
    </section>

    <section id="features" className="border-y border-neutral-100 bg-[#fafafa] px-5 py-20 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-[1120px]">
        <div className="mx-auto max-w-[650px] text-center"><p className="text-[10px] font-bold tracking-[0.24em] text-violet-600">{t.sectionEyebrow}</p><h2 className="mt-4 text-3xl font-semibold tracking-[-1.5px] sm:text-[42px] sm:tracking-[-2px]">{t.sectionTitle}</h2><p className="mt-5 text-sm leading-7 text-neutral-500 sm:text-[15px]">{t.sectionText}</p></div>
        <div className="mt-14 grid gap-4 md:grid-cols-3">
          {[{icon:<WandSparkles size={21}/>,title:t.feature1,desc:t.feature1d},{icon:<Sparkles size={21}/>,title:t.feature2,desc:t.feature2d},{icon:<ImageIcon size={21}/>,title:t.feature3,desc:t.feature3d}].map((item,i)=><article key={i} className="rounded-[24px] border border-neutral-200/80 bg-white p-7 sm:p-8"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">{item.icon}</div><h3 className="mt-6 text-[17px] font-semibold">{item.title}</h3><p className="mt-2 text-[13px] leading-6 text-neutral-500">{item.desc}</p></article>)}
        </div>
      </div>
    </section>

    <section id="how" className="px-5 py-20 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-[1120px]"><div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-[10px] font-bold tracking-[0.24em] text-violet-600">SIMPLE BY DESIGN</p><h2 className="mt-4 text-3xl font-semibold tracking-[-1.5px] sm:text-[40px]">{t.navHow}</h2></div><p className="max-w-md text-sm leading-7 text-neutral-500">{t.sectionText}</p></div>
        <div className="grid gap-8 border-t border-neutral-200 pt-8 md:grid-cols-3">
          {[{n:"01",title:t.step1,desc:t.step1d},{n:"02",title:t.step2,desc:t.step2d},{n:"03",title:t.step3,desc:t.step3d}].map(item=><article key={item.n}><span className="text-[12px] font-semibold tracking-widest text-violet-600">{item.n}</span><h3 className="mt-5 text-xl font-semibold">{item.title}</h3><p className="mt-3 text-sm leading-7 text-neutral-500">{item.desc}</p></article>)}
        </div>
        <div className="mt-14 text-center"><Link href={primaryHref} className="inline-flex items-center gap-2 rounded-full bg-[#171717] px-7 py-4 text-sm font-semibold text-white transition hover:bg-violet-700">{primaryLabel}<ArrowRight size={16}/></Link></div>
      </div>
    </section>

    <footer className="border-t border-neutral-100 px-5 py-8 sm:px-8"><div className="mx-auto flex max-w-[1240px] flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left"><Link href="/" className="text-xl font-black tracking-[-1.5px]">nobe<span className="text-violet-600">.</span></Link><p className="text-xs text-neutral-400">{t.footer}</p><p className="text-[11px] text-neutral-400">© {new Date().getFullYear()} Nobe. All rights reserved.</p></div></footer>
  </main>;
}
