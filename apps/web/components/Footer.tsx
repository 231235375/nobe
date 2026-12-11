"use client";

import { useEffect, useState } from "react";
import { IconArrowUpRight, IconLink } from "@tabler/icons-react";

type FriendLink = { id: string; name: string; url: string };
type SiteSettings = { footerText?: string; siteName?: string };

export default function Footer({ showFriendLinks = true, alwaysShow = false, showOnMobile = false }: { showFriendLinks?: boolean; alwaysShow?: boolean; showOnMobile?: boolean }) {
  const [items, setItems] = useState<FriendLink[]>([]);
  const [footerText, setFooterText] = useState("");

  useEffect(() => {
    Promise.all([
      fetch("/api/friend-links", { cache: "no-store" }).then((response) => response.ok ? response.json() : null),
      fetch("/api/site-settings", { cache: "no-store" }).then((response) => response.ok ? response.json() : null),
    ]).then(([links, settings]: [{ items?: FriendLink[] } | null, SiteSettings | null]) => {
      setItems(Array.isArray(links?.items) ? links.items : []);
      const text = settings?.footerText?.trim() || "";
      setFooterText(text === "Powered by Nobe" ? "" : text);
    }).catch(() => { setItems([]); setFooterText(""); });
  }, []);

  if (!alwaysShow && items.length === 0 && !footerText) return null;

  return (
    <div className={`relative left-1/2 w-screen -translate-x-1/2 ${showOnMobile ? "block" : "hidden md:block"}`}>
      {showFriendLinks && items.length > 0 && (
        <section className="w-full border-t border-border/60 bg-background px-6 py-7">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
              <span className="grid size-7 place-items-center rounded-lg border border-border/70 bg-muted/40"><IconLink className="size-3.5" /></span>
              <span>友情链接</span><span className="h-px w-10 bg-border" />
            </div>
            <nav aria-label="友情链接" className="flex flex-wrap items-center justify-start gap-2.5">
              {items.map((item) => <a key={item.id} href={item.url} target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/20 px-3.5 py-2 text-sm font-medium tracking-wide text-muted-foreground transition-all hover:-translate-y-0.5 hover:border-foreground/30 hover:bg-muted hover:text-foreground">{item.name}<IconArrowUpRight className="size-3.5 opacity-50 transition-opacity group-hover:opacity-100" /></a>)}
            </nav>
          </div>
        </section>
      )}
      <footer className="w-full border-t border-white/[0.06] bg-[#08090D] px-6 py-8 text-zinc-300">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-4">
          {footerText && <p className="whitespace-pre-wrap text-xs leading-6 tracking-[0.12em] text-zinc-400">{footerText}</p>}
          <div className="flex w-full items-center justify-between gap-4 border-t border-white/10 pt-5">
            <span className="font-[var(--font-heading)] text-base font-semibold tracking-[0.28em] text-zinc-100">NOBE<span className="ml-1 text-sky-400">.</span></span>
            <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-zinc-500">AI IMAGE WORKSPACE</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
