"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { IconCheck, IconChevronRight, IconLoader2, IconLock, IconSparkles } from "@tabler/icons-react";

type FormState = {
  siteName: string;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
  confirmPassword: string;
  briaApiKey: string;
  grsaiApiKey: string;
  bananaApiKey: string;
  minimaxH3ApiKey: string;
};

const initialForm: FormState = {
  siteName: "Nobe",
  adminName: "",
  adminEmail: "",
  adminPassword: "",
  confirmPassword: "",
  briaApiKey: "",
  grsaiApiKey: "",
  bananaApiKey: "",
  minimaxH3ApiKey: "",
};

export default function InstallPage() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(initialForm);
  const [step, setStep] = useState<1 | 2>(1);
  const [installToken, setInstallToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setInstallToken(new URLSearchParams(window.location.search).get("token") || "");
    fetch("/api/install", { cache: "no-store" })
      .then((response) => response.json())
      .then((result) => {
        if (result.installed) router.replace("/");
      })
      .catch(() => setError("无法检查安装状态，请刷新页面重试。"))
      .finally(() => setLoading(false));
  }, [router]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!installToken) {
      setError("请使用服务器安装脚本输出的专属安装链接访问此页面。");
      return;
    }
    if (step === 1) {
      setStep(2);
      return;
    }
    if (form.adminPassword !== form.confirmPassword) {
      setError("两次输入的管理员密码不一致。");
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch("/api/install", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, installToken }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "安装失败，请重试。");
      router.replace("/signin?installed=1");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "安装失败，请重试。");
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass = "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 dark:border-white/10 dark:bg-[#0d1c2b] dark:text-white";

  if (loading) {
    return <main className="grid min-h-screen place-items-center bg-slate-50 text-slate-500 dark:bg-[#071321]"><IconLoader2 className="size-7 animate-spin" /></main>;
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_15%_10%,#dbeafe,transparent_34%),radial-gradient(circle_at_90%_85%,#ede9fe,transparent_30%),#f8fafc] px-4 py-10 text-slate-950 dark:bg-[radial-gradient(circle_at_15%_10%,#12375a,transparent_34%),radial-gradient(circle_at_90%_85%,#28204c,transparent_30%),#071321] dark:text-white sm:px-6">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-sky-600 text-white shadow-lg shadow-sky-600/20"><IconSparkles className="size-7" /></div>
          <p className="text-xs font-semibold tracking-[.24em] text-sky-600 dark:text-sky-300">NOBE INSTALLER</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">欢迎安装 Nobe</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">完成基础设置即可开始使用。API Key 可以跳过，安装后随时能在管理后台配置。</p>
        </div>

        <form onSubmit={submit} className="space-y-6 rounded-3xl border border-white/80 bg-white/90 p-5 shadow-[0_28px_90px_-42px_rgba(15,50,90,.35)] backdrop-blur-xl dark:border-white/10 dark:bg-[#102235]/90 sm:p-8">
          {step === 1 && <>
          <section>
            <div className="mb-4 flex items-center gap-3"><span className="grid size-8 place-items-center rounded-xl bg-sky-100 text-sm font-bold text-sky-700 dark:bg-sky-400/15 dark:text-sky-300">01</span><div><h2 className="font-semibold">网站基础信息</h2><p className="text-xs text-slate-500 dark:text-slate-400">设置网站显示名称</p></div></div>
            <label className="block text-sm font-medium">网站名称<input className={inputClass} value={form.siteName} onChange={(e) => update("siteName", e.target.value)} maxLength={80} required /></label>
          </section>

          <section className="border-t border-slate-100 pt-6 dark:border-white/10">
            <div className="mb-4 flex items-center gap-3"><span className="grid size-8 place-items-center rounded-xl bg-sky-100 text-sm font-bold text-sky-700 dark:bg-sky-400/15 dark:text-sky-300">02</span><div><h2 className="font-semibold">管理员账户</h2><p className="text-xs text-slate-500 dark:text-slate-400">安装完成后使用此账户登录后台</p></div></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">管理员名称<input className={inputClass} value={form.adminName} onChange={(e) => update("adminName", e.target.value)} autoComplete="name" required maxLength={40} /></label>
              <label className="block text-sm font-medium">管理员邮箱<input className={inputClass} type="email" value={form.adminEmail} onChange={(e) => update("adminEmail", e.target.value)} autoComplete="email" required /></label>
              <label className="block text-sm font-medium">登录密码<input className={inputClass} type="password" value={form.adminPassword} onChange={(e) => update("adminPassword", e.target.value)} autoComplete="new-password" minLength={8} maxLength={128} required /><span className="mt-1 block text-xs text-slate-400">至少 8 位</span></label>
              <label className="block text-sm font-medium">确认密码<input className={inputClass} type="password" value={form.confirmPassword} onChange={(e) => update("confirmPassword", e.target.value)} autoComplete="new-password" required /></label>
            </div>
          </section>

          </>}
          {step === 2 && <section className="border-t border-slate-100 pt-6 dark:border-white/10">
            <div className="mb-4 flex items-center gap-3"><span className="grid size-8 place-items-center rounded-xl bg-sky-100 text-sm font-bold text-sky-700 dark:bg-sky-400/15 dark:text-sky-300">03</span><div><h2 className="font-semibold">API 服务配置 <span className="ml-1 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">全部选填</span></h2><p className="text-xs text-slate-500 dark:text-slate-400">暂时没有 Key？直接留空，之后可在管理后台添加。</p></div></div>
            <div className="space-y-4">
              <label className="block text-sm font-medium">Bria API Key<input className={inputClass} value={form.briaApiKey} onChange={(e) => update("briaApiKey", e.target.value)} placeholder="可留空，稍后配置" autoComplete="off" /></label>
              <label className="block text-sm font-medium">GrsAI API Key<input className={inputClass} value={form.grsaiApiKey} onChange={(e) => update("grsaiApiKey", e.target.value)} placeholder="可留空，稍后配置" autoComplete="off" /></label>
              <label className="block text-sm font-medium">BananaAPI Key<input className={inputClass} value={form.bananaApiKey} onChange={(e) => update("bananaApiKey", e.target.value)} placeholder="可留空，稍后配置" autoComplete="off" /></label>
              <label className="block text-sm font-medium">MiniMax H3 视频 API Key<input className={inputClass} value={form.minimaxH3ApiKey} onChange={(e) => update("minimaxH3ApiKey", e.target.value)} placeholder="可留空，稍后配置" autoComplete="off" /></label>
            </div>
          </section>}

          {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-400/20 dark:bg-rose-400/10 dark:text-rose-200">{error}</div>}
          <div className="border-t border-slate-100 pt-6 dark:border-white/10">
            {step === 2 && <button type="button" onClick={() => setStep(1)} disabled={submitting} className="mb-3 min-h-11 w-full rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5">上一步</button>}
            <button type="submit" disabled={submitting || !installToken} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-600/20 transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60">
              {submitting ? <><IconLoader2 className="size-4 animate-spin" />正在完成安装…</> : step === 1 ? <>下一步<IconChevronRight className="size-4" /></> : <>完成安装并进入登录<IconChevronRight className="size-4" /></>}
            </button>
            <p className="mt-3 flex items-center justify-center gap-2 text-xs text-slate-400"><IconLock className="size-3.5" />安装完成后，安装入口将自动锁定</p>
          </div>
        </form>
        <p className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-400"><IconCheck className="size-3.5" />密钥在服务器端加密保存，不会展示在公开页面</p>
      </div>
    </main>
  );
}
