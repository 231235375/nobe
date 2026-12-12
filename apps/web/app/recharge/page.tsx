"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import SiteHeader from "@/components/SiteHeader";
import Footer from "@/components/Footer";
import { IconCreditCard, IconSparkles } from "@tabler/icons-react";
import { Button } from "@workspace/ui/components/button";

type RechargePackage = { id: string; name: string; priceCents: number; points: number; bonusPoints: number; description: string };

export default function RechargePage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [packages, setPackages] = useState<RechargePackage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/site-settings", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : { siteName: "Nobe" })
      .then((settings: { siteName?: string }) => {
        if (active) document.title = `购买套餐 - ${settings.siteName?.trim() || "Nobe"}`;
      })
      .catch(() => {
        if (active) document.title = "购买套餐 - Nobe";
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!isPending && !session) router.replace("/signin?callbackURL=%2Frecharge");
  }, [isPending, session, router]);

  useEffect(() => {
    let active = true;
    fetch("/api/recharge/packages", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : { packages: [] })
      .then((result) => { if (active) setPackages(Array.isArray(result.packages) ? result.packages : []); })
      .catch(() => { if (active) setPackages([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  if (isPending || !session) return <main className="grid min-h-screen place-items-center text-sm text-muted-foreground">正在加载…</main>;

  return <div className="flex min-h-screen flex-col bg-background text-foreground">
    <SiteHeader />
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 md:py-14">
      <div className="mb-8">
        <Button size="sm" className="mb-1 rounded-full px-5 shadow-sm" render={<Link href="/workspace" />} nativeButton={false}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="mr-2 h-4 w-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>返回工作台</Button>
        <div className="mt-5 flex items-center gap-3"><span className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary"><IconCreditCard size={22}/></span><div><h1 className="text-2xl font-bold tracking-tight">积分充值</h1><p className="mt-1 text-sm text-muted-foreground">选择适合你的积分套餐，解锁更多 AI 图像处理次数。</p></div></div>
      </div>
      {loading ? <div className="rounded-2xl border p-10 text-center text-sm text-muted-foreground">正在加载套餐…</div> : packages.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-12 text-center"><IconSparkles className="mx-auto size-8 text-muted-foreground"/><h2 className="mt-3 font-semibold">暂时没有可购买的套餐</h2><p className="mt-1 text-sm text-muted-foreground">充值套餐正在准备中，请稍后再来。</p></div>
      ) : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{packages.map((item) => <article key={item.id} className="relative flex flex-col rounded-2xl border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
        <div className="flex items-start justify-between gap-3"><div><h2 className="text-lg font-semibold">{item.name}</h2>{item.description&&<p className="mt-1 text-sm text-muted-foreground">{item.description}</p>}</div><span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">积分套餐</span></div>
        <div className="mt-6"><span className="text-3xl font-bold tracking-tight">¥{(item.priceCents/100).toFixed(2)}</span></div>
        <div className="mt-4 rounded-xl bg-muted/50 p-4"><p className="text-sm text-muted-foreground">可获得积分</p><p className="mt-1 text-2xl font-bold tabular-nums">{(item.points+item.bonusPoints).toLocaleString()}</p><p className="mt-1 text-xs text-muted-foreground">基础 {item.points.toLocaleString()} {item.bonusPoints>0 ? "+ 赠送 "+item.bonusPoints.toLocaleString() : ""}</p></div>
        <button type="button" disabled className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-muted px-4 text-sm font-semibold text-muted-foreground disabled:cursor-not-allowed">支付通道准备中</button>
      </article>)}</div>}
      <div className="mt-8 rounded-2xl border bg-muted/30 p-4 text-sm text-muted-foreground">当前为充值套餐展示阶段，微信支付、第三方支付宝及支付宝官方支付接口尚未启用。支付通道接入并完成验证后，才会开放实际付款和积分到账功能。</div>
    </main>
    <Footer />
  </div>;
}
