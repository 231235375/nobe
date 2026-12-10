import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { role: true } });
  if (user?.role !== "admin") redirect("/account");

  const [users, jobs, credits] = await Promise.all([
    prisma.user.count(),
    prisma.removalJob.count(),
    prisma.creditTransaction.count(),
  ]);
  const recentUsers = await prisma.user.findMany({
    orderBy: { createdAt: "desc" }, take: 12,
    select: { id: true, name: true, email: true, role: true, credits: true, createdAt: true },
  });

  return <main className="dashboard-shell">
    <header className="dashboard-header"><Link href="/" className="brand">nobe<span>.</span></Link><nav><Link href="/account">返回账户</Link><span>管理后台</span></nav></header>
    <section className="dashboard-content">
      <p className="eyebrow">ADMINISTRATION</p><h1>管理后台</h1><p className="auth-muted">查看 Nobe 用户与平台运行概况。</p>
      <div className="stat-grid">
        <article className="stat-card"><span>注册用户</span><strong>{users}</strong><small>全部账户</small></article>
        <article className="stat-card"><span>抠图任务</span><strong>{jobs}</strong><small>累计任务记录</small></article>
        <article className="stat-card"><span>积分流水</span><strong>{credits}</strong><small>累计变动记录</small></article>
      </div>
      <section className="content-panel"><div className="panel-heading"><h2>最近注册用户</h2></div>
        <div className="table-wrap"><table><thead><tr><th>用户</th><th>邮箱</th><th>角色</th><th>积分</th><th>注册时间</th></tr></thead><tbody>
          {recentUsers.map(item=><tr key={item.id}><td>{item.name}</td><td>{item.email}</td><td>{item.role === "admin" ? "管理员" : "用户"}</td><td>{item.credits}</td><td>{item.createdAt.toLocaleDateString("zh-CN")}</td></tr>)}
        </tbody></table></div>
      </section>
    </section>
  </main>;
}
