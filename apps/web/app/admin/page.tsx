"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/components/language-provider";
import LanguageToggle from "@/components/LanguageToggle";

type Overview = {
  stats: { users: number; processedImages: number; invitations: number; outstandingPoints: number };
  recentUsers: { id: string; name: string; email: string; role: string; createdAt: string }[];
  recentImages: { id: string; originalName: string; userId: string; createdAt: string }[];
};

export default function AdminPage() {
  const { t } = useLanguage();
  const [data, setData] = useState<Overview | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [loading, setLoading] = useState(true);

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

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-5 py-8">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <Link href="/" className="text-sm text-muted-foreground hover:underline">Nobe</Link>
          <h1 className="mt-2 text-3xl font-bold">{t("adminTitle")}</h1>
        </div>
        <LanguageToggle />
      </header>
      {loading && <p className="text-muted-foreground">Loading…</p>}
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
          <section className="mt-8 grid gap-8 lg:grid-cols-2">
            <div className="overflow-hidden rounded-xl border">
              <h2 className="border-b p-4 font-semibold">{t("recentUsers")}</h2>
              <div className="divide-y">
                {data.recentUsers.map((user) => (
                  <div key={user.id} className="p-4">
                    <p className="font-medium">{user.name} <span className="text-xs text-muted-foreground">({user.role})</span></p>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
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
        </>
      )}
    </main>
  );
}
