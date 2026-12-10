"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await authClient.signIn.email({ email, password });
      if (result.error) throw new Error(result.error.message || "邮箱或密码不正确。");
      router.push("/account");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "登录失败，请稍后重试。");
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-shell">
    <Link href="/" className="brand">nobe<span>.</span></Link>
    <section className="auth-card">
      <p className="eyebrow">WELCOME BACK</p>
      <h1>欢迎回来</h1>
      <p className="auth-muted">登录账户，继续你的图片创作。</p>
      <form onSubmit={submit} className="auth-form">
        <label>邮箱<input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="name@example.com"/></label>
        <label>密码<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required placeholder="输入密码"/></label>
        {error && <p className="form-error">{error}</p>}
        <button className="primary-button" disabled={busy}>{busy ? "正在登录…" : "登录"}</button>
      </form>
      <p className="auth-foot">还没有账户？ <Link href="/register">免费注册</Link></p>
    </section>
    <p className="auth-legal">安全登录 · 你的账户数据仅用于 Nobe 服务。</p>
  </main>;
}
