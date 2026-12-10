"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ArrowLeft, ArrowUpRight, Check, ChevronDown, Gift, Image as ImageIcon, Languages, Sparkles, WandSparkles } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useLocale, type Locale } from "@/components/locale-provider";

function RegisterForm() {
  const router = useRouter();
  const search = useSearchParams();
  const inviteCode = search.get("invite");
  const { locale, setLocale, t } = useLocale();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [languageOpen, setLanguageOpen] = useState(false);
  const languages: { id: Locale; label: string }[] = [
    { id: "zh-CN", label: "简体中文" }, { id: "en", label: "English" }, { id: "ja", label: "日本語" },
  ];

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await authClient.signUp.email({ name, email, password });
      if (result.error) throw new Error(result.error.message || t.registerError);
      router.push("/workspace");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.authGenericError);
    } finally {
      setBusy(false);
    }
  }

  return <main className="min-h-screen bg-[#f7f7f9] p-3 text-[#171717] sm:p-5">
    <div className="mx-auto grid min-h-[calc(100vh-24px)] max-w-[1440px] overflow-hidden rounded-[26px] border border-black/[0.04] bg-white shadow-[0_24px_90px_rgba(20,20,30,0.07)] sm:min-h-[calc(100vh-40px)] sm:rounded-[32px] lg:grid-cols-[1.04fr_0.96fr]">
      <section className="relative hidden min-h-[780px] overflow-hidden bg-[#17151f] p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_18%_12%,rgba(133,94,255,0.42),transparent_42%),radial-gradient(ellipse_at_88%_88%,rgba(93,60,180,0.34),transparent_45%)]"/>
        <div className="absolute -right-36 top-1/4 h-[520px] w-[520px] rounded-full border border-white/[0.08]"/>
        <div className="absolute -right-20 top-[31%] h-[390px] w-[390px] rounded-full border border-white/[0.08]"/>
        <div className="absolute right-8 top-[34%] h-[300px] w-[300px] rounded-full bg-gradient-to-br from-violet-400/20 to-fuchsia-500/10 blur-2xl"/>
        <div className="relative z-10 flex items-center gap-2 text-[27px] font-black tracking-[-2px]">nobe<span className="text-violet-300">.</span></div>
        <div className="relative z-10 my-auto max-w-[540px] py-16">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 py-2 text-[11px] tracking-wide text-violet-100"><Sparkles size={14}/>{t.authTag}</div>
          <h1 className="text-[48px] font-semibold leading-[1.12] tracking-[-2.8px] xl:text-[58px]">{t.titleA}<br/><span className="bg-gradient-to-r from-violet-200 via-violet-300 to-fuchsia-200 bg-clip-text text-transparent">{t.titleB}</span></h1>
          <p className="mt-7 max-w-[430px] text-[14px] leading-8 text-white/55">{t.subtitle}</p>
          <div className="mt-12 rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm">
            <div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-400/15 text-violet-200"><Gift size={21}/></div><div><p className="text-sm font-semibold">+10</p><p className="mt-1 text-xs text-white/50">{t.registerDesc}</p></div><Check className="ml-auto text-violet-200" size={18}/></div>
          </div>
        </div>
        <div className="relative z-10 flex items-center justify-between text-[11px] text-white/35"><span>© {new Date().getFullYear()} Nobe</span><span>{t.privacy}</span></div>
      </section>

      <section className="flex min-h-[calc(100vh-24px)] flex-col px-5 py-6 sm:px-10 sm:py-9 lg:min-h-[780px] lg:px-12 xl:px-20">
        <header className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-[25px] font-black tracking-[-2px] lg:hidden">nobe<span className="text-violet-600">.</span></Link>
          <Link href="/" className="hidden items-center gap-2 text-xs text-neutral-400 transition hover:text-neutral-800 lg:inline-flex"><ArrowLeft size={14}/>{t.backHome}</Link>
          <div className="relative ml-auto">
            <button onClick={() => setLanguageOpen(!languageOpen)} className="flex items-center gap-2 rounded-full border border-neutral-200 px-3 py-2 text-xs text-neutral-600 hover:bg-neutral-50"><Languages size={15}/>{languages.find(x=>x.id===locale)?.label}<ChevronDown size={13}/></button>
            {languageOpen && <div className="absolute right-0 top-11 z-20 w-36 rounded-xl border border-neutral-200 bg-white p-1.5 shadow-xl">{languages.map(item=><button key={item.id} onClick={()=>{setLocale(item.id);setLanguageOpen(false);}} className={`block w-full rounded-lg px-3 py-2 text-left text-xs hover:bg-neutral-50 ${locale===item.id?"font-semibold text-violet-700":"text-neutral-600"}`}>{item.label}</button>)}</div>}
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-[410px] flex-1 flex-col justify-center py-10">
          <div className="mb-7"><div className="mb-5 flex h-12 w-12 items-center justify-center rounded-[16px] bg-violet-50 text-violet-700"><ImageIcon size={22}/></div><p className="mb-3 text-[10px] font-bold tracking-[0.24em] text-violet-600">CREATE ACCOUNT</p><h2 className="text-[32px] font-semibold tracking-[-1.6px]">{t.registerTitle}</h2><p className="mt-3 text-[13px] leading-6 text-neutral-500">{t.registerDesc}</p></div>
          {inviteCode && <div className="mb-5 rounded-xl border border-violet-100 bg-violet-50/70 px-4 py-3 text-xs leading-5 text-violet-700">{t.inviteDetected}{inviteCode}. {t.invitePending}</div>}
          <form onSubmit={submit} className="grid gap-4">
            <label className="grid gap-2 text-[12px] font-semibold text-neutral-700">{t.name}<input autoComplete="name" value={name} onChange={e=>setName(e.target.value)} required maxLength={40} placeholder={t.namePlaceholder} className="h-[49px] rounded-xl border border-neutral-200 bg-white px-4 text-[13px] font-normal outline-none transition placeholder:text-neutral-300 focus:border-violet-400 focus:ring-4 focus:ring-violet-500/[0.08]"/></label>
            <label className="grid gap-2 text-[12px] font-semibold text-neutral-700">{t.email}<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder={t.emailPlaceholder} className="h-[49px] rounded-xl border border-neutral-200 bg-white px-4 text-[13px] font-normal outline-none transition placeholder:text-neutral-300 focus:border-violet-400 focus:ring-4 focus:ring-violet-500/[0.08]"/></label>
            <label className="grid gap-2 text-[12px] font-semibold text-neutral-700">{t.password}<input type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} placeholder={t.passwordPlaceholder} className="h-[49px] rounded-xl border border-neutral-200 bg-white px-4 text-[13px] font-normal outline-none transition placeholder:text-neutral-300 focus:border-violet-400 focus:ring-4 focus:ring-violet-500/[0.08]"/></label>
            {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-xs leading-5 text-red-600">{error}</p>}
            <button className="mt-1 flex h-[52px] items-center justify-center gap-2 rounded-xl bg-[#17151f] text-[13px] font-semibold text-white transition hover:bg-violet-700 disabled:cursor-wait disabled:opacity-60" disabled={busy}>{busy ? t.registering : t.registerAction}<ArrowUpRight size={16}/></button>
          </form>
          <p className="mt-6 text-center text-[12px] text-neutral-500">{t.hasAccount} <Link href="/login" className="ml-1 font-semibold text-violet-700 hover:text-violet-900">{t.goLogin}</Link></p>
        </div>
        <footer className="text-center text-[10px] leading-5 text-neutral-400">{t.registerFoot}</footer>
      </section>
    </div>
  </main>;
}

export default function RegisterPage() {
  return <Suspense fallback={<main className="flex min-h-screen items-center justify-center bg-[#f7f7f9] text-sm text-neutral-400">Loading…</main>}><RegisterForm /></Suspense>;
}
