"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatedThemeToggler } from "@workspace/ui/components/animated-theme-toggler";
import { Button } from "@workspace/ui/components/button";
import LanguageToggle from "@/components/LanguageToggle";
import { useLanguage } from "@/components/language-provider";
import { IconMenu2, IconX, IconSunMoon } from "@tabler/icons-react";

type Props = {
  authMode?: "guest" | "authenticated" | "pending";
};

export default function MobileHeaderMenu({ authMode = "authenticated" }: Props) {
  const [open, setOpen] = useState(false);
  const { t } = useLanguage();

  return (
    <div className="relative md:hidden">
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="mobile-header-menu"
        className="h-10 w-10 rounded-xl"
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <IconX className="size-5" /> : <IconMenu2 className="size-5" />}
      </Button>
      {open && (
        <>
          <button
            type="button"
            aria-label="Close menu"
            className="fixed inset-0 z-[80] cursor-default"
            onClick={() => setOpen(false)}
          />
          <div
            id="mobile-header-menu"
            className="absolute right-0 top-full z-[90] mt-2 w-64 rounded-2xl border bg-background p-4 shadow-xl"
          >
            <div className="flex items-center justify-between gap-3 border-b pb-3">
              <span className="text-sm font-medium">{t("settings")}</span>
              <LanguageToggle />
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                <IconSunMoon className="size-4" />
                Theme
              </span>
              <AnimatedThemeToggler className="flex h-9 w-9 items-center justify-center rounded-lg border hover:bg-muted" />
            </div>
            {authMode !== "authenticated" && (
              <div className="grid grid-cols-2 gap-2 border-t pt-3">
                {authMode === "pending" ? (
                  <div className="col-span-2 h-10 animate-pulse rounded-lg bg-muted" />
                ) : (
                  <>
                    <Link href="/signup" onClick={() => setOpen(false)} className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">
                      {t("signUp")}
                    </Link>
                    <Link href="/signin" onClick={() => setOpen(false)} className="inline-flex h-10 items-center justify-center rounded-lg bg-secondary px-3 text-sm font-medium text-secondary-foreground transition-colors hover:bg-secondary/80">
                      {t("signIn")}
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
