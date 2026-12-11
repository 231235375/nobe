"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/language-provider";

type ReferralData = {
  referralUrl: string;
  invitedCount: number;
  transactions: { id: string; amount: number; type: string; createdAt: string }[];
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

  const labels: Record<string, string> = {
    signup_bonus: t("signupBonus"),
    background_removal: t("processingCost"),
    processing_refund: t("processingRefund"),
    referral_reward: t("referralReward"),
    referral_bonus: t("referralBonus"),
    admin_adjustment: t("adminAdjustment"),
  };

  return (
    <section className="w-full max-w-4xl rounded-xl border bg-card p-4 md:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-semibold">{t("inviteFriends")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("friendsInvited")}: {data.invitedCount}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{t("inviteReward")}</p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <input
            readOnly
            value={data.referralUrl}
            aria-label={t("inviteFriends")}
            className="h-10 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm sm:w-72"
            onFocus={(event) => event.currentTarget.select()}
          />
          <button
            type="button"
            onClick={copyLink}
            className="h-10 shrink-0 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            {copied ? t("copied") : t("copyLink")}
          </button>
        </div>
      </div>
      {data.transactions?.length > 0 && (
        <div className="mt-4 border-t pt-3">
          <h3 className="mb-2 text-sm font-medium">{t("pointHistory")}</h3>
          <div className="space-y-2">
            {data.transactions.slice(0, 6).map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 text-xs">
                <span className="text-muted-foreground">{labels[item.type] || item.type} · {new Date(item.createdAt).toLocaleDateString()}</span>
                <span className={item.amount > 0 ? "font-semibold text-green-600" : "font-semibold"}>{item.amount > 0 ? "+" : ""}{item.amount}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
