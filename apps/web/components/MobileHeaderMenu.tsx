"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { AnimatedThemeToggler } from "@workspace/ui/components/animated-theme-toggler";
import LanguageToggle from "@/components/LanguageToggle";
import { useLanguage } from "@/components/language-provider";
import { IconDots, IconX, IconSunMoon, IconChevronDown, IconLogout, IconUserCircle } from "@tabler/icons-react";

type Item = { id: string; label: string; url: string; parentId: string | null };
type Props = {
  authMode?: "guest" | "authenticated" | "pending";
  surface?: "home" | "app";
  isAdmin?: boolean;
  pointsBalance?: number;
  hidePoints?: boolean;
};

export default function MobileHeaderMenu({ authMode = "authenticated", surface = "home", isAdmin = false, pointsBalance, hidePoints = false }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [currentPointsBalance, setCurrentPointsBalance] = useState<number | undefined>(pointsBalance);
  const { t, language } = useLanguage();

  useEffect(() => {
    let active = true;
    fetch(`/api/navigation?surface=${surface}&mobile=true&lang=${language}`, { cache: "no-store" })
      .then((response) => response.ok ? response.json() : { items: [] })
      .then((data) => { if (active) setItems(Array.isArray(data.items) ? data.items : []); })
      .catch(() => { if (active) setItems([]); });
    return () => { active = false; };
  }, [surface, language]);

  useEffect(() => {
    if (!open || authMode !== "authenticated") return;
    let active = true;
    fetch(`/api/account/points?lang=${language}`, { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { if (active && typeof data?.balance === "number") setCurrentPointsBalance(data.balance); })
      .catch(() => {});
    return () => { active = false; };
  }, [open, authMode, language]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && (triggerRef.current?.contains(target) || menuRef.current?.contains(target))) return;
      setOpen(false);
      setExpanded(null);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  const visibleItems = surface === "app" ? items.filter((item) => item.url !== "/") : items;
  const roots = visibleItems.filter((item) => !item.parentId);
  const close = () => { setOpen(false); setExpanded(null); };
  const menuLink = "flex min-h-11 items-center rounded-xl px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted active:bg-muted";

  return (
    <div className="relative xl:hidden">
      <button ref={triggerRef} type="button" aria-label={open ? t("close") : t("settings")} aria-expanded={open} aria-controls="mobile-header-menu" onClick={() => setOpen((value) => !value)} className="flex h-10 min-w-10 items-center justify-center rounded-xl border border-border/70 bg-background/80 text-foreground shadow-sm transition-all hover:bg-muted hover:shadow active:scale-95">
        {open ? <IconX className="size-5" /> : <IconDots className="size-6" />}
      </button>
      {open && (
        <>
          <div ref={menuRef} id="mobile-header-menu" onClick={(event) => { if (event.target === event.currentTarget) close(); }} className="absolute right-0 top-full z-[90] mt-3 max-h-[min(78vh,620px)] w-[min(88vw,350px)] overflow-y-auto rounded-2xl border border-border/70 bg-background p-3 shadow-2xl shadow-black/15">
            {roots.length > 0 && (
              <nav aria-label={({ zh: "手机版网站导航", en: "Mobile site navigation", ja: "モバイルサイトナビゲーション", ko: "모바일 사이트 탐색", fr: "Navigation mobile du site", de: "Mobile Seitennavigation" })[language]} className="space-y-1 border-b pb-3">
                {roots.map((root) => {
                  const children = visibleItems.filter((item) => item.parentId === root.id);
                  return <div key={root.id}>
                    <div className="flex items-center gap-1">
                      <Link href={root.url} onClick={close} className={menuLink + " min-w-0 flex-1"}>{root.label}</Link>
                      {children.length > 0 && <button type="button" aria-label={({ zh: `展开${root.label}子菜单`, en: `Expand ${root.label} submenu`, ja: `${root.label}のサブメニューを展開`, ko: `${root.label} 하위 메뉴 펼치기`, fr: `Développer le sous-menu ${root.label}`, de: `Untermenü ${root.label} erweitern` })[language]} aria-expanded={expanded === root.id} onClick={() => setExpanded(expanded === root.id ? null : root.id)} className="flex size-10 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted"><IconChevronDown className={`size-4 transition-transform ${expanded === root.id ? "rotate-180" : ""}`} /></button>}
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
                {surface === "home" && <Link href="/workspace" onClick={close} className={menuLink}>{t("goToApp")}</Link>}
                <Link href="/account" onClick={close} className={menuLink}><IconUserCircle className="size-4 text-muted-foreground" />{t("account")}</Link>
                {surface === "app" && isAdmin && <Link href="/admin" onClick={close} className={menuLink + " bg-[#111] text-white hover:bg-[#292929]"}>{t("adminTitle")}</Link>}
              </div>
            )}
            <div className="mt-3 flex items-center justify-between gap-3 border-t pt-3">
              <div className="flex shrink-0 items-center gap-2 rounded-xl px-1 py-1">
                <span className="flex items-center gap-1.5 whitespace-nowrap text-sm font-medium"><IconSunMoon className="size-4 text-muted-foreground" />{t("appearanceLabel")}</span>
                <AnimatedThemeToggler className="flex h-10 w-10 items-center justify-center rounded-xl border hover:bg-muted" />
              </div>
              <div className="min-w-0 flex-1">
                <LanguageToggle />
              </div>
            </div>
            {authMode === "authenticated" && !hidePoints && typeof currentPointsBalance === "number" && (
              <div className="mt-3 flex items-center justify-between rounded-xl border border-primary/20 bg-primary/5 px-3 py-2.5 text-sm">
                <span className="font-medium text-muted-foreground">{t("points")}</span>
                <span className="flex items-center gap-3"><span className="font-semibold tabular-nums text-primary">{currentPointsBalance}</span><Link href="/recharge" onClick={close} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">{t("recharge")}</Link></span>
              </div>
            )}
            {surface === "app" && authMode === "authenticated" && (
              <button
                type="button"
                disabled={signingOut}
                onClick={async () => {
                  setSigningOut(true);
                  try {
                    await authClient.signOut();
                    close();
                    router.push("/signin");
                    router.refresh();
                  } catch (error) {
                    console.error("Sign out failed:", error);
                    setSigningOut(false);
                  }
                }}
                className="mt-2 flex min-h-11 w-full items-center gap-2 rounded-xl border border-red-200/70 px-3 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/30"
              >
                <IconLogout className="size-4" />
                {signingOut ? t("signingOut") : t("signOut")}
              </button>
            )}

          </div>
        </>
      )}
    </div>
  );
}
