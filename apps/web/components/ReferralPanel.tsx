"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/language-provider";

type ReferralData = {
  referralUrl: string;
  invitedCount: number;
};

export default function ReferralPanel() {
  const { t } = useLanguage();
  const [data, setData] = useState<ReferralData | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/referrals", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load referral details");
        return response.json() as Promise<ReferralData>;
      })
      .then((value) => {
        if (active) setData(value);
      })
      .catch((error) => console.error("Failed to load referral details:", error));
    return () => {
      active = false;
    };
  }, []);

  async function copyLink() {
    if (!data?.referralUrl) return;
    try {
      await navigator.clipboard.writeText(data.referralUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Could not copy referral link:", error);
    }
  }

  if (!data) return null;

  return (
    <section className="mt-7 w-full rounded-2xl border bg-background p-5 shadow-sm md:p-6">
      <div className="flex flex-col gap-5">
        <div>
          <h2 className="text-lg font-semibold">{t("inviteFriends")}</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {t("friendsInvited")}: <span className="font-semibold text-foreground">{data.invitedCount}</span>
          </p>
          <p className="mt-2 text-sm text-muted-foreground">{t("inviteReward")}</p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:flex-row">
          <input
            readOnly
            value={data.referralUrl}
            aria-label={t("inviteFriends")}
            className="h-11 min-w-0 flex-1 rounded-lg border bg-muted/30 px-3 text-sm"
            onFocus={(event) => event.currentTarget.select()}
          />
          <button
            type="button"
            onClick={copyLink}
            className="h-11 shrink-0 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {copied ? t("copied") : t("copyLink")}
          </button>
        </div>
      </div>
    </section>
  );
}
