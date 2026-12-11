"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { useLanguage } from "@/components/language-provider";
import LanguageToggle from "@/components/LanguageToggle";
import { Button } from "@workspace/ui/components/button";

type Profile = { id: string; name: string; email: string; image: string | null; createdAt: string; role: string };
export default function AccountPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const { data: session, isPending } = authClient.useSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!isPending && !session) router.replace("/signin");
    if (session) fetch("/api/account/profile", { cache: "no-store" }).then(async r => { if (!r.ok) throw new Error("无法加载账户信息"); return r.json(); }).then((p: Profile) => { setProfile(p); setName(p.name); }).catch(e => setMessage(e.message));
  }, [isPending, session, router]);
  async function save(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try { const r = await fetch("/api/account/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) }); const data = await r.json(); if (!r.ok) throw new Error(data.error || "保存失败"); setProfile(data); setName(data.name); setMessage("昵称已更新"); await authClient.getSession({ query: { disableCookieCache: true } }); }
    catch (e) { setMessage(e instanceof Error ? e.message : "保存失败"); } finally { setBusy(false); }
  }
  if (isPending || (!profile && session)) return <main className="grid min-h-screen place-items-center">{t("loading")}</main>;
  if (!session) return null;
  return <main className="min-h-screen bg-muted/30"><header className="flex h-16 items-center justify-between border-b bg-background px-5 md:px-8"><Link href="/" className="font-semibold tracking-wide">NOBE</Link><LanguageToggle /></header><div className="mx-auto max-w-3xl p-5 md:p-10"><Link href="/app" className="text-sm text-muted-foreground hover:underline">← 返回工作台</Link><h1 className="mt-5 text-2xl font-bold">{t("account")}</h1><p className="mt-1 text-sm text-muted-foreground">查看和修改你的账户资料。</p><section className="mt-7 rounded-2xl border bg-background p-6"><div className="mb-6 flex items-center gap-4"><div className="grid size-14 place-items-center rounded-full bg-[#111] text-xl font-semibold text-white">{(profile?.name || session.user.name || session.user.email).trim().charAt(0).toUpperCase()}</div><div><p className="font-semibold">{profile?.name || session.user.name}</p><p className="text-sm text-muted-foreground">{profile?.email || session.user.email}</p></div></div><form onSubmit={save} className="grid gap-4"><label className="text-sm font-medium">昵称<input value={name} onChange={e=>setName(e.target.value)} maxLength={40} required className="mt-2 w-full rounded-lg border bg-background px-3 py-2.5"/></label><label className="text-sm font-medium">邮箱地址<input value={profile?.email || session.user.email} readOnly className="mt-2 w-full rounded-lg border bg-muted px-3 py-2.5 text-muted-foreground"/><span className="mt-1 block text-xs text-muted-foreground">邮箱暂不支持在此修改。</span></label><div className="text-xs text-muted-foreground">注册时间：{profile ? new Date(profile.createdAt).toLocaleString() : "—"}</div><Button type="submit" disabled={busy || name.trim() === profile?.name}>{busy ? "保存中…" : "保存资料"}</Button>{message&&<p role="status" className="text-sm">{message}</p>}</form></section></div></main>;
}
