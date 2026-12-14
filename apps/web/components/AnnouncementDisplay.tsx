"use client";

import { useLanguage } from "@/components/language-provider";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

type Announcement = { id: string; title: string; content: string; style: "banner" | "modal"; buttonText: string };

export default function AnnouncementDisplay() {
  const { t, language } = useLanguage();
  const pathname = usePathname();
  const [item, setItem] = useState<Announcement | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (pathname !== "/" && pathname !== "/app" && pathname !== "/workspace") return;
    let cancelled = false;
    fetch(`/api/announcements?lang=${language}`, { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((result) => {
        if (cancelled || !result?.item) return;
        const announcement = result.item as Announcement;
        setItem(announcement);
        try { setDismissed(window.localStorage.getItem("nobe-announcement-dismissed") === announcement.id); }
        catch { setDismissed(false); }
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, [pathname, language]);

  function close() {
    if (item) {
      try { window.localStorage.setItem("nobe-announcement-dismissed", item.id); } catch { /* storage may be unavailable */ }
    }
    setDismissed(true);
  }

  if (!item || dismissed || (pathname !== "/" && pathname !== "/app" && pathname !== "/workspace")) return null;

  if (item.style === "banner") return (
    <div role="status" className="relative z-40 flex w-full items-center justify-center gap-3 bg-[#111111] px-10 py-3 text-center text-sm text-white shadow-sm">
      <span className="font-semibold text-[#f59e0b]">{item.title}</span>
      <span className="whitespace-pre-wrap">{item.content}</span>
      <button type="button" onClick={close} aria-label={t("close")} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full px-2 py-1 text-lg leading-none text-white/75 transition hover:bg-white/10 hover:text-white">×</button>
    </div>
  );

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="nobe-announcement-title" className="fixed inset-0 z-[100] grid place-items-center bg-black/60 p-5 backdrop-blur-sm">
      <div className="relative w-full max-w-lg rounded-2xl border border-white/10 bg-background p-7 text-foreground shadow-2xl">
        <button type="button" onClick={close} aria-label={t("close")} className="absolute right-4 top-4 rounded-full px-2 py-1 text-xl leading-none text-muted-foreground transition hover:bg-muted hover:text-foreground">×</button>
        <div className="mb-4 inline-flex rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold tracking-wide text-amber-600">NOBE · {t("announcementLabel")}</div>
        <h2 id="nobe-announcement-title" className="pr-6 text-xl font-semibold">{item.title}</h2>
        <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">{item.content}</p>
        <button type="button" onClick={close} className="mt-7 w-full rounded-xl bg-[#111111] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#292929]">{item.buttonText}</button>
      </div>
    </div>
  );
}
