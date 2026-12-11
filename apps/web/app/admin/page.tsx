"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useLanguage } from "@/components/language-provider";
import LanguageToggle from "@/components/LanguageToggle";

type Overview = {
  stats: { users: number; processedImages: number; invitations: number; outstandingPoints: number };
  recentUsers: { id: string; name: string; email: string; role: string; createdAt: string }[];
  recentImages: { id: string; originalName: string; userId: string; createdAt: string }[];
  recentInvitations: { id: string; status: string; createdAt: string; rewardedAt: string | null; inviter: { email: string }; invitedUser: { email: string } }[];
};

export default function AdminPage() {
  const { t } = useLanguage();
  const [data, setData] = useState<Overview | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState("");
  const [amount, setAmount] = useState("10");
  const [reason, setReason] = useState("");
  const [adjusting, setAdjusting] = useState(false);
  const [adjustMessage, setAdjustMessage] = useState("");

  useEffect(() => {
    fetch("/api/admin/overview", { cache: "no-store" })
      .then(async (response) => {
        if (response.status === 403 || response.status === 401) {
          setForbidden(true);
          return null;
        }
        if (!response.ok) throw new Error("Unable to load dashboard");
        return response.json() as Promise<Overview>;
      })
      .then((value) => { if (value) setData(value); })
      .catch((error) => console.error("Admin dashboard error:", error))
      .finally(() => setLoading(false));
  }, []);

  const date = (value: string) => new Date(value).toLocaleString();

  async function submitAdjustment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAdjusting(true);
    setAdjustMessage("");
    try {
      const response = await fetch("/api/admin/points", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, amount: Number(amount), reason }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Adjustment rejected");
      setAdjustMessage(t("adjustmentSuccess"));
      setReason("");
    } catch (error) {
      setAdjustMessage(error instanceof Error ? error.message : t("adjustmentError"));
    } finally {
      setAdjusting(false);
    }
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-5 py-8">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <Link href="/" className="text-sm text-muted-foreground hover:underline">Nobe</Link>
          <h1 className="mt-2 text-3xl font-bold">{t("adminTitle")}</h1>
        </div>
        <LanguageToggle />
      </header>
      {loading && <p className="text-muted-foreground">{t("loading")}</p>}
      {forbidden && <p className="rounded-lg border p-5 text-sm">{t("adminForbidden")}</p>}
      {data && (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              [t("totalUsers"), data.stats.users],
              [t("totalImages"), data.stats.processedImages],
              [t("totalInvitations"), data.stats.invitations],
              [t("totalPoints"), data.stats.outstandingPoints],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-xl border bg-card p-5">
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="mt-2 text-3xl font-semibold">{value}</p>
              </div>
            ))}
          </section>

          <section className="mt-8 rounded-xl border p-5">
            <h2 className="mb-4 font-semibold">{t("adjustPoints")}</h2>
            <form onSubmit={submitAdjustment} className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm">
                {t("targetUserId")}
                <input required value={userId} onChange={(event) => setUserId(event.target.value)} className="h-10 rounded-md border bg-background px-3" />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                {t("amount")}
                <input required type="number" min="-10000" max="10000" step="1" value={amount} onChange={(event) => setAmount(event.target.value)} className="h-10 rounded-md border bg-background px-3" />
              </label>
              <label className="flex flex-col gap-1 text-sm sm:col-span-2">
                {t("reason")}
                <input required maxLength={200} value={reason} onChange={(event) => setReason(event.target.value)} className="h-10 rounded-md border bg-background px-3" />
              </label>
              <div className="flex items-center gap-3 sm:col-span-2">
                <button type="submit" disabled={adjusting} className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50">{adjusting ? t("loading") : t("submitAdjustment")}</button>
                {adjustMessage && <p role="status" className="text-sm text-muted-foreground">{adjustMessage}</p>}
              </div>
            </form>
          </section>

          <section className="mt-8 grid gap-8 lg:grid-cols-2">
            <div className="overflow-hidden rounded-xl border">
              <h2 className="border-b p-4 font-semibold">{t("recentUsers")}</h2>
              <div className="divide-y">
                {data.recentUsers.map((user) => (
                  <div key={user.id} className="p-4">
                    <p className="font-medium">{user.name} <span className="text-xs text-muted-foreground">({user.role})</span></p>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <p className="break-all text-xs text-muted-foreground">{user.id}</p>
                      <button type="button" onClick={() => setUserId(user.id)} className="shrink-0 text-xs underline">{t("useUser")}</button>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{date(user.createdAt)}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="overflow-hidden rounded-xl border">
              <h2 className="border-b p-4 font-semibold">{t("recentImages")}</h2>
              <div className="divide-y">
                {data.recentImages.map((item) => (
                  <div key={item.id} className="p-4">
                    <p className="font-medium">{item.originalName}</p>
                    <p className="text-xs text-muted-foreground">{t("user")}: {item.userId}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{date(item.createdAt)}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="mt-8 overflow-hidden rounded-xl border">
            <h2 className="border-b p-4 font-semibold">{t("recentInvitations")}</h2>
            <div className="divide-y">
              {data.recentInvitations.map((invitation) => (
                <div key={invitation.id} className="grid gap-1 p-4 text-sm sm:grid-cols-3">
                  <p><span className="text-muted-foreground">{t("inviter")}: </span>{invitation.inviter.email}</p>
                  <p><span className="text-muted-foreground">{t("invitee")}: </span>{invitation.invitedUser.email}</p>
                  <p><span className="text-muted-foreground">{t("invitationStatus")}: </span>{invitation.status}</p>
                </div>
              ))}
              {data.recentInvitations.length === 0 && <p className="p-4 text-sm text-muted-foreground">—</p>}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
