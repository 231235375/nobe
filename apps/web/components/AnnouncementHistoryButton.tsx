"use client";

import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { IconBell, IconLoader2, IconX } from "@tabler/icons-react";

type AnnouncementItem = {
  id: string;
  title: string;
  content: string;
  style: "banner" | "modal";
  createdAt: string;
  startsAt: string | null;
  endsAt: string | null;
};

const localeMap = { zh: "zh-CN", en: "en-US", ja: "ja-JP", ko: "ko-KR", fr: "fr-FR", de: "de-DE" } as const;

export default function AnnouncementHistoryButton() {
  const { language } = useLanguage();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const closeEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeEscape);
    };
  }, [open]);

  async function loadHistory() {
    setLoading(true);
    try {
      const response = await fetch(`/api/announcements?history=1&lang=${language}`, { cache: "no-store" });
      if (!response.ok) throw new Error("Unable to load announcements");
      const data = await response.json();
      setItems(Array.isArray(data.items) ? data.items : []);
      setLoaded(true);
    } catch {
      setItems([]);
      setLoaded(false);
    } finally {
      setLoading(false);
    }
  }

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next && !loaded && !loading) await loadHistory();
  }

  const labels = {
    zh: { title: "历史公告", empty: "暂无历史公告", loading: "正在加载公告…", retry: "重新加载", close: "关闭公告列表", unread: "公告" },
    en: { title: "Past announcements", empty: "No past announcements", loading: "Loading announcements…", retry: "Reload", close: "Close announcements", unread: "Announcements" },
    ja: { title: "過去のお知らせ", empty: "過去のお知らせはありません", loading: "読み込み中…", retry: "再読み込み", close: "お知らせを閉じる", unread: "お知らせ" },
    ko: { title: "지난 공지", empty: "지난 공지가 없습니다", loading: "공지 불러오는 중…", retry: "다시 불러오기", close: "공지 닫기", unread: "공지" },
    fr: { title: "Annonces précédentes", empty: "Aucune annonce précédente", loading: "Chargement des annonces…", retry: "Recharger", close: "Fermer les annonces", unread: "Annonces" },
    de: { title: "Frühere Ankündigungen", empty: "Keine früheren Ankündigungen", loading: "Ankündigungen werden geladen…", retry: "Neu laden", close: "Ankündigungen schließen", unread: "Ankündigungen" },
  }[language];
  const dateLocale = localeMap[language];

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={labels.unread}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="relative inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-border/70 bg-background/80 text-foreground shadow-sm transition hover:bg-muted hover:shadow active:scale-95"
      >
        <IconBell className="size-[18px]" stroke={1.8} />
      </button>
      {open && (
        <section role="dialog" aria-label={labels.title} className="fixed left-1/2 top-[76px] z-[150] w-[min(calc(100vw-24px),380px)] -translate-x-1/2 overflow-hidden rounded-2xl border border-border/70 bg-background text-foreground shadow-2xl shadow-black/20 md:absolute md:left-auto md:right-0 md:top-full md:mt-3 md:w-[min(90vw,380px)] md:translate-x-0">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-semibold"><IconBell className="size-4 text-primary" />{labels.title}</div>
            <button type="button" onClick={() => setOpen(false)} aria-label={labels.close} className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"><IconX className="size-4" /></button>
          </div>
          <div className="max-h-[min(65vh,480px)] overflow-y-auto p-3">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"><IconLoader2 className="size-4 animate-spin" />{labels.loading}</div>
            ) : items.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">{labels.empty}</p>
            ) : (
              <div className="space-y-2">
                {items.map((item) => (
                  <article key={item.id} className="rounded-xl border border-border/70 bg-muted/20 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="min-w-0 text-sm font-semibold leading-5">{item.title}</h3>
                      <time className="shrink-0 pt-0.5 text-[10px] text-muted-foreground">{new Intl.DateTimeFormat(dateLocale, { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(item.createdAt))}</time>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-5 text-muted-foreground">{item.content}</p>
                    {item.endsAt && new Date(item.endsAt).getTime() < Date.now() && (
                      <p className="mt-2 text-[10px] text-muted-foreground">{language === "zh" ? "已结束" : language === "ja" ? "終了" : language === "ko" ? "종료됨" : language === "fr" ? "Terminé" : language === "de" ? "Beendet" : "Ended"}</p>
                    )}
                  </article>
                ))}
              </div>
            )}
            {!loading && !loaded && <button type="button" onClick={() => { void loadHistory(); }} className="mt-2 w-full rounded-lg border px-3 py-2 text-xs font-medium hover:bg-muted">{labels.retry}</button>}
          </div>
        </section>
      )}
    </div>
  );
}
