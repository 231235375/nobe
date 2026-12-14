"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/components/language-provider";

type Item = { id: string; label: string; url: string; parentId: string | null };
export default function DynamicNavigation({ surface }: { surface: "home" | "app" }) {
  const { language } = useLanguage();
  const navigationLabel = ({ zh: "网站导航", en: "Site navigation", ja: "サイトナビゲーション", ko: "사이트 탐색", fr: "Navigation du site", de: "Seitennavigation" })[language];
  const [items, setItems] = useState<Item[]>([]);
  useEffect(() => {
    let active = true;
    fetch(`/api/navigation?surface=${surface}&lang=${language}`, { cache: "no-store" })
      .then((response) => response.ok ? response.json() : { items: [] })
      .then((data) => { if (active) setItems(Array.isArray(data.items) ? data.items : []); })
      .catch(() => { if (active) setItems([]); });
    return () => { active = false; };
  }, [surface, language]);

  const isHomeLink = (url: string) => {
    const trimmed = url.trim().toLowerCase();
    const normalized = trimmed.endsWith("/") ? trimmed.slice(0, -1) : trimmed;
    return normalized === "" || normalized === "/" || normalized === "https://www.nobe.cc" || normalized === "https://nobe.cc";
  };
  const visibleItems = surface === "app" ? items.filter((item) => !isHomeLink(item.url) && item.label.trim().toLowerCase() !== "nobe") : items;
  const roots = visibleItems.filter((item) => !item.parentId);
  if (!roots.length) return null;
  const linkClass = "whitespace-nowrap rounded-md px-2 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground";
  return (
    <nav aria-label={navigationLabel} className="flex min-w-0 items-center gap-1 overflow-x-auto">
      {roots.map((root) => {
        const children = visibleItems.filter((item) => item.parentId === root.id);
        return children.length ? (
          <div key={root.id} className="group relative">
            <Link href={root.url} className={linkClass}>{root.label}<span className="ml-1 text-[10px]">▾</span></Link>
            <div className="invisible absolute left-0 top-full z-[60] min-w-40 translate-y-1 rounded-xl border bg-background p-1 opacity-0 shadow-xl transition-all group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
              {children.map((child) => <Link key={child.id} href={child.url} className="block rounded-lg px-3 py-2.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">{child.label}</Link>)}
            </div>
          </div>
        ) : <Link key={root.id} href={root.url} className={linkClass}>{root.label}</Link>;
      })}
    </nav>
  );
}
