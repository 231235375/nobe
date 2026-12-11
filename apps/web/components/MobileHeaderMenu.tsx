"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatedThemeToggler } from "@workspace/ui/components/animated-theme-toggler";
import LanguageToggle from "@/components/LanguageToggle";
import { useLanguage } from "@/components/language-provider";
import { IconDots, IconX, IconSunMoon, IconChevronDown, IconLanguage } from "@tabler/icons-react";

type Item = { id: string; label: string; url: string; parentId: string | null };
type Props = {
  authMode?: "guest" | "authenticated" | "pending";
  surface?: "home" | "app";
  isAdmin?: boolean;
};

export default function MobileHeaderMenu({ authMode = "authenticated", surface = "home", isAdmin = false }: Props) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const { t } = useLanguage();

  useEffect(() => {
    let active = true;
    fetch(`/api/navigation?surface=${surface}&mobile=true`, { cache: "no-store" })
      .then((response) => response.ok ? response.json() : { items: [] })
      .then((data) => { if (active) setItems(Array.isArray(data.items) ? data.items : []); })
      .catch(() => { if (active) setItems([]); });
    return () => { active = false; };
  }, [surface]);

  const roots = items.filter((item) => !item.parentId);
  const close = () => { setOpen(false); setExpanded(null); };
  const menuLink = "flex min-h-11 items-center rounded-xl px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted active:bg-muted";

  return (
    <div className="relative md:hidden">
      <button type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-header-menu" onClick={() => setOpen((value) => !value)} className="flex h-10 min-w-10 items-center justify-center rounded-xl border border-border/70 bg-background/80 text-foreground shadow-sm transition-all hover:bg-muted hover:shadow active:scale-95">
        {open ? <IconX className="size-5" /> : <IconDots className="size-6" />}
      </button>
      {open && (
        <>
          <button type="button" aria-label="Close menu" className="fixed inset-0 z-[80] cursor-default bg-transparent" onClick={close} />
          <div id="mobile-header-menu" className="absolute right-0 top-full z-[90] mt-3 max-h-[min(78vh,620px)] w-[min(88vw,350px)] overflow-y-auto rounded-2xl border border-border/70 bg-background p-3 shadow-2xl shadow-black/15">
            <div className="mb-2 flex items-center justify-between px-2 pb-2">
              <div><p className="text-sm font-semibold">{t("settings")}</p><p className="text-xs text-muted-foreground">Menu</p></div>
              <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] text-muted-foreground">{surface === "home" ? "Nobe" : "Workspace"}</span>
            </div>
            {roots.length > 0 && (
              <nav aria-label="手机版网站导航" className="space-y-1 border-b pb-3">
                {roots.map((root) => {
                  const children = items.filter((item) => item.parentId === root.id);
                  return <div key={root.id}>
                    <div className="flex items-center gap-1">
                      <Link href={root.url} onClick={close} className={menuLink + " min-w-0 flex-1"}>{root.label}</Link>
                      {children.length > 0 && <button type="button" aria-label={`展开${root.label}子菜单`} aria-expanded={expanded === root.id} onClick={() => setExpanded(expanded === root.id ? null : root.id)} className="flex size-10 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted"><IconChevronDown className={`size-4 transition-transform ${expanded === root.id ? "rotate-180" : ""}`} /></button>}
                    </div>
                    {children.length > 0 && expanded === root.id && <div className="ml-3 mt-1 space-y-1 border-l pl-3">{children.map((child) => <Link key={child.id} href={child.url} onClick={close} className={menuLink + " min-h-10 text-muted-foreground"}>{child.label}</Link>)}</div>}
                  </div>;
                })}
              </nav>
            )}
            {authMode === "pending" ? <div className="mt-3 h-11 animate-pulse rounded-xl bg-muted" /> : authMode === "guest" ? (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Link href="/signup" onClick={close} className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90">{t("signUp")}</Link>
                <Link href="/signin" onClick={close} className="inline-flex h-11 items-center justify-center rounded-xl border bg-background px-3 text-sm font-semibold transition-colors hover:bg-muted">{t("signIn")}</Link>
              </div>
            ) : (
              <div className="mt-3 space-y-1">
                {surface === "home" && <Link href="/app" onClick={close} className={menuLink}>{t("goToApp")}</Link>}
                {surface === "app" && <Link href="/referrals" onClick={close} className={menuLink}>{t("inviteFriends")}</Link>}
                {surface === "app" && isAdmin && <Link href="/admin" onClick={close} className={menuLink + " bg-[#111] text-white hover:bg-[#292929]"}>{t("adminTitle")}</Link>}
              </div>
            )}
            <div className="mt-3 space-y-2 border-t pt-3">
              <div className="flex items-center justify-between rounded-xl bg-muted/40 px-3 py-2.5">
                <span className="flex items-center gap-2 text-sm font-semibold"><span className="grid size-7 place-items-center rounded-lg bg-primary/10 text-xs font-bold text-primary">文A</span><span>切换语言 / Language</span></span>
                <LanguageToggle />
              </div>
              <div className="flex items-center justify-between rounded-xl px-3 py-2.5">
                <span className="flex items-center gap-2 text-sm font-medium"><IconSunMoon className="size-4 text-muted-foreground" />{t("settings") === "设置" ? "外观主题" : "Appearance"}</span>
                <AnimatedThemeToggler className="flex h-10 w-10 items-center justify-center rounded-xl border hover:bg-muted" />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
