"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { useLanguage } from "@/components/language-provider";
import SiteHeader from "@/components/SiteHeader";
import ReferralPanel from "@/components/ReferralPanel";
import { Button } from "@workspace/ui/components/button";

export default function ReferralsPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (!isPending && !session) router.replace("/signin");
  }, [isPending, session, router]);

  if (isPending) return <main className="grid min-h-screen place-items-center">{t("loading")}</main>;
  if (!session) return null;

  return (
    <main className="min-h-screen bg-muted/30">
      <SiteHeader />
      <div className="mx-auto w-full max-w-3xl p-5 md:p-10">
        <Button size="sm" className="mb-1 rounded-full px-5 shadow-sm" render={<Link href="/workspace" />} nativeButton={false}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="mr-2 h-4 w-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5" />
            <path d="m12 19-7-7 7-7" />
          </svg>
          {t("goToApp")}
        </Button>
        <h1 className="mt-5 text-2xl font-bold">{t("inviteFriends")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">邀请好友加入 Nobe，与好友一起体验高品质 AI 抠图。</p>
        <ReferralPanel />
      </div>
    </main>
  );
}
