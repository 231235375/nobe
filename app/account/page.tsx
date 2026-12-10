import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { LogoutButton } from "./logout-button";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true, email: true, credits: true, inviteCode: true,
      role: true, createdAt: true,
      creditTransactions: { orderBy: { createdAt: "desc" }, take: 8,
        select: { amount: true, type: true, description: true, createdAt: true } },
      jobs: { orderBy: { createdAt: "desc" }, take: 8,
        select: { id: true, originalName: true, status: true, createdAt: true } },
    },
  });
  if (!user) redirect("/login");

  return <main className="dashboard-shell">
    <header className="dashboard-header"><Link href="/" className="brand">nobe<span>.</span></Link><nav><Link href="/">工作台</Link><span>{user.email}</span><LogoutButton /></nav></header>
    <section className="dashboard-content">
      <p className="eyebrow">YOUR WORKSPACE</p>
      <h1>你好，{user.name}</h1>
      <p className="auth-muted">管理你的账户、积分与图片记录。</p>
      <div className="stat-grid">
        <article className="stat-card"><span>可用积分</span><strong>{user.credits}</strong><small>注册赠送 10 积分</small></article>
        <article className="stat-card"><span>账户类型</span><strong className="stat-text">{user.role === "admin" ? "管理员" : "普通用户"}</strong><small>注册于 {user.createdAt.toLocaleDateString("zh-CN")}</small></article>
        <article className="stat-card"><span>专属邀请码</span><strong className="stat-code">{user.inviteCode}</strong><small>邀请奖励功能正在完善</small></article>
      </div>
      <div className="panel-grid">
        <section className="content-panel"><div className="panel-heading"><h2>最近积分记录</h2></div>
          {user.creditTransactions.length ? <ul className="record-list">{user.creditTransactions.map(item=><li key={item.type+item.createdAt.toISOString()}><div><strong>{item.description}</strong><small>{item.createdAt.toLocaleString("zh-CN")}</small></div><b className={item.amount >= 0 ? "positive" : "negative"}>{item.amount > 0 ? "+" : ""}{item.amount}</b></li>)}</ul> : <p className="empty-state">暂时还没有积分记录。</p>}
        </section>
        <section className="content-panel"><div className="panel-heading"><h2>最近抠图记录</h2></div>
          {user.jobs.length ? <ul className="record-list">{user.jobs.map(job=><li key={job.id}><div><strong>{job.originalName}</strong><small>{job.createdAt.toLocaleString("zh-CN")}</small></div><span className="status-pill">{job.status}</span></li>)}</ul> : <p className="empty-state">完成图片处理后，记录会显示在这里。</p>}
        </section>
      </div>
      {user.role === "admin" && <Link href="/admin" className="admin-link">进入管理后台 →</Link>}
    </section>
  </main>;
}
