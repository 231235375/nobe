"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@workspace/ui/components/button";
import { Avatar, AvatarFallback, AvatarImage } from "@workspace/ui/components/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@workspace/ui/components/dropdown-menu";
import { IconGift, IconLogout, IconSettings, IconUserCircle } from "@tabler/icons-react";

export default function AvatarDropdown({ session }: { session: NonNullable<ReturnType<typeof authClient.useSession>["data"]> }) {
  const { t } = useLanguage();
  const [signingOut, setSigningOut] = useState(false);
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function handleMouseEnter() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(true);
  }

  function handleMouseLeave() {
    closeTimer.current = setTimeout(() => setOpen(false), 120);
  }

  async function handleSignOut() { setSigningOut(true); await authClient.signOut(); window.location.href = "/"; }
  const initials = (session.user.name || session.user.email || "N").trim().charAt(0).toUpperCase();

  return (
    <div className="hidden xl:block" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="User menu" className="rounded-full cursor-pointer" />}>
          <Avatar><AvatarImage src={session.user.image ?? undefined} alt={session.user.name || "User"}/><AvatarFallback className="bg-[#111111] font-semibold text-white">{initials}</AvatarFallback></Avatar>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuGroup><DropdownMenuLabel><p className="text-sm font-semibold">{session.user.name}</p><p className="text-xs opacity-70">{session.user.email}</p></DropdownMenuLabel></DropdownMenuGroup>
          <DropdownMenuSeparator/>
          <DropdownMenuGroup>
            <DropdownMenuItem render={<Link href="/account"/>}><IconUserCircle/>{t("account")}</DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/referrals"/>}><IconGift/>{t("inviteFriends")}</DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/settings"/>}><IconSettings/>{t("settings")}</DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator/>
          <DropdownMenuItem className="cursor-pointer" disabled={signingOut} onClick={handleSignOut}><IconLogout className="size-4"/>{signingOut ? t("signingOut") : t("signOut")}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
