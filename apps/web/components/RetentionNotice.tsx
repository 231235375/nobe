"use client";

import { useEffect, useState } from "react";
import { IconAlertTriangle } from "@tabler/icons-react";

const messages: Record<string, { label: string; expired: string; days: string; hours: string; minutes: string }> = {
  zh: { label: "图片将在", expired: "图片已到期，正在清理", days: "天", hours: "小时", minutes: "分钟后自动删除", },
  en: { label: "Auto-deletes in", expired: "Expired — scheduled for deletion", days: "d", hours: "h", minutes: "m", },
  ja: { label: "自動削除まで", expired: "期限切れ — 削除処理中", days: "日", hours: "時間", minutes: "分", },
  ko: { label: "자동 삭제까지", expired: "만료됨 — 삭제 대기 중", days: "일", hours: "시간", minutes: "분", },
  fr: { label: "Suppression dans", expired: "Expirée — suppression en attente", days: "j", hours: "h", minutes: "min", },
  de: { label: "Automatische Löschung in", expired: "Abgelaufen — Löschung vorgemerkt", days: "T", hours: "Std.", minutes: "Min.", },
};

export default function RetentionNotice({ expiresAt, language }: { expiresAt: string; language: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const remaining = new Date(expiresAt).getTime() - now;
  const copy = messages[language] ?? messages.en!;
  if (remaining <= 0) {
    return (
      <div className="flex items-center gap-1.5 rounded-md bg-destructive/10 px-2.5 py-2 text-xs text-destructive">
        <IconAlertTriangle size={14} />
        <span>{copy.expired}</span>
      </div>
    );
  }

  const totalMinutes = Math.ceil(remaining / 60_000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  const time = [
    days > 0 ? `${days}${copy.days}` : "",
    hours > 0 ? `${hours}${copy.hours}` : "",
    `${minutes}${copy.minutes}`,
  ].filter(Boolean).join(" ");

  return (
    <div className="flex items-center gap-1.5 rounded-md bg-amber-500/10 px-2.5 py-2 text-xs text-amber-700 dark:text-amber-300">
      <IconAlertTriangle size={14} className="shrink-0" />
      <span>{copy.label} <strong>{time}</strong></span>
    </div>
  );
}
