"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { IconAlertCircle, IconX } from "@tabler/icons-react";

type ErrorDetail = { message: string };
export function showErrorDialog(message: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<ErrorDetail>("nobe:error", { detail: { message } }));
  }
}

export default function GlobalErrorDialog() {
  const { t } = useLanguage();
  const [message, setMessage] = useState("");
  useEffect(() => {
    const handleError = (event: Event) => {
      const detail = (event as CustomEvent<ErrorDetail>).detail;
      if (detail?.message) setMessage(detail.message);
    };
    window.addEventListener("nobe:error", handleError);
    return () => window.removeEventListener("nobe:error", handleError);
  }, []);
  useEffect(() => {
    if (!message) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMessage("");
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [message]);
  if (!message) return null;
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setMessage(""); }}>
      <section role="alertdialog" aria-modal="true" aria-labelledby="nobe-error-title" className="w-full max-w-md rounded-2xl border border-red-200/70 bg-background p-6 shadow-2xl">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-500/10 text-red-600"><IconAlertCircle size={30} stroke={1.8} /></div>
        <h2 id="nobe-error-title" className="text-center text-lg font-semibold">{t("errorTitle")}</h2>
        <p className="mt-3 break-words text-center text-sm leading-6 text-muted-foreground">{message}</p>
        <button type="button" onClick={() => setMessage("")} className="mt-6 flex h-11 w-full items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground">{t("confirm")}</button>
        <button type="button" aria-label={t("close")} onClick={() => setMessage("")} className="absolute right-5 top-5 hidden"><IconX size={18} /></button>
      </section>
    </div>
  );
}
