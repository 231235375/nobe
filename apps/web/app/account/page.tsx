"use client";

import { showErrorDialog } from "@/components/GlobalErrorDialog";

import { useEffect, useState, type FormEvent, type ChangeEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { useLanguage } from "@/components/language-provider";
import SiteHeader from "@/components/SiteHeader";
import { Button } from "@workspace/ui/components/button";

type Profile = { id: string; uid: number; name: string; email: string; image: string | null; createdAt: string; role: string };
export default function AccountPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const { data: session, isPending } = authClient.useSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [pointsBalance, setPointsBalance] = useState(0);
  const [pointsHistory, setPointsHistory] = useState<{ id: string; amount: number; type: string; description: string | null; createdAt: string }[]>([]);
  const [pointsError, setPointsError] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [couponBusy, setCouponBusy] = useState(false);
  const [couponMessage, setCouponMessage] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  async function loadPoints() {
    try {
      const response = await fetch("/api/account/points", { cache: "no-store" });
      if (!response.ok) throw new Error("无法加载积分记录");
      const data = await response.json();
      setPointsBalance(Number(data.balance) || 0);
      setPointsHistory(Array.isArray(data.transactions) ? data.transactions : []);
      setPointsError("");
    } catch (error) {
      showErrorDialog(error instanceof Error ? error.message : "无法加载积分记录");
    }
  }

  async function redeemCoupon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCouponBusy(true); setCouponMessage("");
    try {
      const response = await fetch("/api/account/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponCode }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "卡券兑换失败");
      setCouponCode("");
      setCouponMessage(`兑换成功，已增加 ${result.points} 积分。`);
      await loadPoints();
    } catch (error) {
      showErrorDialog(error instanceof Error ? error.message : "卡券兑换失败");
    } finally { setCouponBusy(false); }
  }

  async function loadProfile() {
    const response = await fetch("/api/account/profile", { cache: "no-store" });
    if (!response.ok) throw new Error("无法加载账户信息");
    const data = await response.json() as Profile;
    setProfile(data);
    setName(data.name);
  }

  useEffect(() => {
    if (!isPending && !session) router.replace("/signin");
    if (session) {
      loadProfile().catch((error: unknown) => setMessage(error instanceof Error ? error.message : "无法加载账户信息"));
      loadPoints();
    }
  }, [isPending, session, router]);

  async function save(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/account/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "保存失败");
      setProfile(data); setName(data.name); setMessage("昵称已更新");
      await authClient.getSession({ query: { disableCookieCache: true } });
    } catch (error) {
      showErrorDialog(error instanceof Error ? error.message : "保存失败");
    } finally { setBusy(false); }
  }

  async function uploadAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setAvatarBusy(true); setMessage("");
    try {
      const form = new FormData(); form.append("file", file);
      const response = await fetch("/api/account/avatar", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "头像上传失败");
      setProfile(data.profile);
      await authClient.getSession({ query: { disableCookieCache: true } });
      setMessage("头像已更新");
    } catch (error) {
      showErrorDialog(error instanceof Error ? error.message : "头像上传失败");
    } finally {
      setAvatarBusy(false);
      event.target.value = "";
    }
  }

  async function changePassword(event: FormEvent) {
    event.preventDefault(); setPasswordMessage("");
    if (newPassword.length < 8) { setPasswordMessage("新密码至少需要 8 位"); return; }
    if (newPassword !== confirmPassword) { setPasswordMessage("两次输入的新密码不一致"); return; }
    setPasswordBusy(true);
    try {
      const result = await authClient.changePassword({ currentPassword, newPassword });
      if (result.error) throw new Error(result.error.message || "密码修改失败，请检查当前密码");
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
      setPasswordMessage("密码修改成功");
    } catch (error) {
      showErrorDialog(error instanceof Error ? error.message : "密码修改失败，请检查当前密码");
    } finally { setPasswordBusy(false); }
  }

  if (isPending || (!profile && session)) return <main className="grid min-h-screen place-items-center">{t("loading")}</main>;
  if (!session) return null;
  const initials = (profile?.name || session.user.name || session.user.email).trim().charAt(0).toUpperCase();

  return <main className="min-h-screen bg-muted/30">
    <SiteHeader />
    <div className="mx-auto max-w-3xl p-5 md:p-10">
      <Button size="sm" className="mb-1 rounded-full px-5 shadow-sm" render={<Link href="/workspace" />} nativeButton={false}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="mr-2 h-4 w-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>{t("goToApp")}</Button>
      <h1 className="mt-5 text-2xl font-bold">{t("account")}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{t("accountDesc")}</p>

      <section className="mt-7 rounded-2xl border bg-background p-6">
        <h2 className="mb-5 text-lg font-semibold">{t("profileTitle")}</h2>
        <div className="mb-6 flex flex-wrap items-center gap-4">
          <div className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-full bg-[#111] text-xl font-semibold text-white">
            {profile?.image ? <Image src={profile.image} alt="用户头像" fill unoptimized className="object-cover" /> : initials}
          </div>
          <div className="min-w-0 flex-1"><p className="font-semibold">{profile?.name || session.user.name}</p><p className="text-sm text-muted-foreground">{profile?.email || session.user.email}</p></div>
          <label className="inline-flex cursor-pointer items-center rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted">
            {avatarBusy ? "上传中…" : "上传 / 更换头像"}
            <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={avatarBusy} onChange={uploadAvatar} />
          </label>
          <p className="w-full text-xs text-muted-foreground">{t("avatarHint")}</p>
        </div>
        <div className="mb-5 rounded-xl bg-muted/60 px-4 py-3"><p className="text-xs text-muted-foreground">{t("uidLabel")}</p><p className="mt-1 font-mono text-xl font-semibold">{profile ? profile.uid : "—"}</p><p className="mt-1 text-xs text-muted-foreground">{t("uidHint")}</p></div>
        <form onSubmit={save} className="grid gap-4">
          <label className="text-sm font-medium">{t("nickname")}<input value={name} onChange={e => setName(e.target.value)} maxLength={40} required className="mt-2 w-full rounded-lg border bg-background px-3 py-2.5" /></label>
          <label className="text-sm font-medium">{t("emailLabel")}<input value={profile?.email || session.user.email} readOnly className="mt-2 w-full rounded-lg border bg-muted px-3 py-2.5 text-muted-foreground" /><span className="mt-1 block text-xs text-muted-foreground">{t("emailEditHint")}</span></label>
          <div className="text-xs text-muted-foreground">{t("createdLabel")}：{profile ? new Date(profile.createdAt).toLocaleString() : "—"}</div>
          <Button type="submit" disabled={busy || name.trim() === profile?.name}>{busy ? t("saving") : t("saveProfile")}</Button>
          {message && <p role="status" className="text-sm">{message}</p>}
        </form>
      </section>

      <section className="mt-6 rounded-2xl border bg-background p-6">
        <h2 className="text-lg font-semibold">{t("couponTitle")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("couponDesc")}</p>
        <form onSubmit={redeemCoupon} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input value={couponCode} onChange={e=>setCouponCode(e.target.value.toUpperCase())} maxLength={50} required autoCapitalize="characters" autoCorrect="off" spellCheck={false} placeholder={t("couponPlaceholder")} className="min-w-0 flex-1 rounded-lg border bg-background px-3 py-2.5 font-mono text-sm tracking-wide"/>
          <Button type="submit" disabled={couponBusy || !couponCode.trim()}>{couponBusy?"核销中…":"立即兑换"}</Button>
        </form>
        {couponMessage&&<p role="status" className="mt-3 text-sm">{couponMessage}</p>}
      </section>

      <section className="mt-6 rounded-2xl border bg-background p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">{t("pointHistory")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t("points")}</p>
          </div>
          <div className="rounded-xl bg-muted/60 px-5 py-3 text-right">
            <p className="text-xs text-muted-foreground">{t("points")}</p>
            <p className="text-2xl font-bold">{pointsBalance}</p>
          </div>
        </div>
        <div className="mt-5">
          {pointsError ? (
            <p role="alert" className="text-sm text-red-600">{pointsError}</p>
          ) : pointsHistory.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">暂无积分记录</p>
          ) : (
            <div className="divide-y">
              {pointsHistory.map((entry) => {
                const label = entry.type === "signup_bonus" ? t("signupBonus")
                  : entry.type === "background_removal" ? t("processingCost")
                  : entry.type === "processing_refund" ? t("processingRefund")
                  : entry.type === "referral_reward" ? t("referralReward")
                  : entry.type === "referral_bonus" ? t("referralBonus")
                  : entry.type === "coupon_redemption" ? "卡券兑换"
                  : entry.type === "admin_adjustment" ? t("adminAdjustment")
                  : entry.type;
                return (
                  <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium">{label}</p>
                      {entry.description && <p className="text-xs text-muted-foreground">{entry.description}</p>}
                      <p className="text-xs text-muted-foreground">{new Date(entry.createdAt).toLocaleString()}</p>
                    </div>
                    <span className={entry.amount > 0 ? "shrink-0 font-semibold text-green-600" : "shrink-0 font-semibold"}>
                      {entry.amount > 0 ? "+" : ""}{entry.amount}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="mt-6 rounded-2xl border bg-background p-6">
        <h2 className="text-lg font-semibold">修改密码</h2>
        <p className="mt-1 text-sm text-muted-foreground">为保障账户安全，修改密码前需要验证当前密码。</p>
        <form onSubmit={changePassword} className="mt-5 grid gap-4">
          <label className="text-sm font-medium">当前密码<input type="password" autoComplete="current-password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} required className="mt-2 w-full rounded-lg border bg-background px-3 py-2.5" /></label>
          <label className="text-sm font-medium">新密码<input type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={e => setNewPassword(e.target.value)} required className="mt-2 w-full rounded-lg border bg-background px-3 py-2.5" /><span className="mt-1 block text-xs text-muted-foreground">至少 8 位。</span></label>
          <label className="text-sm font-medium">确认新密码<input type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required className="mt-2 w-full rounded-lg border bg-background px-3 py-2.5" /></label>
          <Button type="submit" disabled={passwordBusy || !currentPassword || !newPassword || !confirmPassword}>{passwordBusy ? "修改中…" : "确认修改密码"}</Button>
          {passwordMessage && <p role="status" className="text-sm">{passwordMessage}</p>}
        </form>
      </section>
    </div>
  </main>;
}
