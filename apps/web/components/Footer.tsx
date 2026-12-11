"use client";

import { useEffect, useState } from "react";

type FriendLink = { id: string; name: string; url: string };
type SiteSettings = { footerText?: string; siteName?: string };

export default function Footer() {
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

  if (items.length === 0 && !footerText) return null;

  return (
    <footer className="hidden md:flex w-full flex-col items-center justify-center gap-3 border-t px-6 py-5 text-sm text-muted-foreground">
      {footerText && <p className="whitespace-pre-wrap text-center">{footerText}</p>}
      {items.length > 0 && <>
        <h2 className="text-xs font-semibold uppercase tracking-wider">友情链接</h2>
        <nav aria-label="友情链接" className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          {items.map((item) => (
            <a key={item.id} href={item.url} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-foreground hover:underline">
              {item.name}
            </a>
          ))}
        </nav>
      </>}
    </footer>
  );
}
