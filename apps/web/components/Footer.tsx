"use client";

import { useEffect, useState } from "react";

type FriendLink = { id: string; name: string; url: string };

export default function Footer() {
  const [items, setItems] = useState<FriendLink[]>([]);

  useEffect(() => {
    fetch("/api/friend-links", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => setItems(Array.isArray(data?.items) ? data.items : []))
      .catch(() => setItems([]));
  }, []);

  if (items.length === 0) return null;

  return (
    <footer className="hidden md:flex w-full flex-col items-center justify-center border-t px-6 py-5 text-sm text-muted-foreground">
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider">友情链接</h2>
      <nav aria-label="友情链接" className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
        {items.map((item) => (
          <a key={item.id} href={item.url} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-foreground hover:underline">
            {item.name}
          </a>
        ))}
      </nav>
    </footer>
  );
}
