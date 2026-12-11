"use client";

import { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { AnimatedThemeToggler } from "@workspace/ui/components/animated-theme-toggler";
import AvatarDropdown from "@/components/AvatarDropdown";
import LanguageToggle from "@/components/LanguageToggle";
import ReferralPanel from "@/components/ReferralPanel";
import { Button } from "@workspace/ui/components/button";
import { useLanguage } from "@/components/language-provider";

export default function ReferralsPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (!isPending && !session) router.replace("/signin");
  }, [isPending, session, router]);

  if (isPending || !session) return null;

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b bg-background/80 px-6 py-2 backdrop-blur-md md:px-10 md:py-4">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between">
          <Link href="/app" className="flex items-center gap-2 hover:opacity-90">
            <Image src="/logo.png" alt="Nobe" width={28} height={28} />
            <h1 className="text-2xl font-bold">Nobe</h1>
          </Link>
          <div className="flex items-center gap-4">
            <LanguageToggle />
            <AnimatedThemeToggler className="hover:cursor-pointer" />
            <AvatarDropdown session={session} />
          </div>
        </div>
      </header>
      <main className="mx-auto flex min-h-[calc(100vh-70px)] w-full max-w-4xl flex-col gap-6 px-6 py-8 md:px-10">
        <div>
          <Button className="rounded-full px-5 shadow-sm" render={<Link href="/app" />} nativeButton={false}>← {t("goToApp")}
          </Button>
          <h2 className="mt-6 text-2xl font-semibold">{t("inviteFriends")}</h2>
        </div>
        <ReferralPanel />
      </main>
    </>
  );
}
