"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { authClient } from "@/lib/auth-client";

function RegisterForm() {
  const router = useRouter();
  const search = useSearchParams();
  const inviteCode = search.get("invite");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await authClient.signUp.email({ name, email, password });
      if (result.error) throw new Error(result.error.message || "注册失败，请检查填写内容。");
      router.push("/account");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "注册失败，请稍后重试。");
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-shell">
    <Link href="/" className="brand">nobe<span>.</span></Link>
    <section className="auth-card">
      <p className="eyebrow">CREATE YOUR ACCOUNT</p>
      <h1>创建你的 Nobe 账户</h1>
      <p className="auth-muted">注册即赠送 10 积分，开启你的图片工作流。</p>
      {inviteCode && <div className="invite-note">已检测到邀请码：{inviteCode}。邀请奖励将在邀请功能上线后启用。</div>}
      <form onSubmit={submit} className="auth-form">
        <label>昵称<input autoComplete="name" value={name} onChange={e=>setName(e.target.value)} required maxLength={40} placeholder="你的称呼"/></label>
        <label>邮箱<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="name@example.com"/></label>
        <label>密码<input type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} placeholder="至少 8 位"/></label>
        {error && <p className="form-error">{error}</p>}
        <button className="primary-button" disabled={busy}>{busy ? "正在创建账户…" : "注册并领取 10 积分"}</button>
      </form>
      <p className="auth-foot">已有账户？ <Link href="/login">立即登录</Link></p>
    </section>
    <p className="auth-legal">继续注册即表示你同意合理使用 Nobe 服务。</p>
  </main>;
}

export default function RegisterPage() {
  return <Suspense fallback={<main className="auth-shell"><p>正在加载…</p></main>}><RegisterForm /></Suspense>;
}
