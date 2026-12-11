"use client";

import { useLanguage } from "@/components/language-provider";

export default function LanguageToggle() {
  const { language, toggleLanguage } = useLanguage();
  return (
    <button
      type="button"
      onClick={toggleLanguage}
      aria-label={language === "zh" ? "Switch to English" : "切换到中文"}
      title={language === "zh" ? "Switch to English" : "切换到中文"}
      className="inline-flex h-9 items-center justify-center rounded-full border px-3 text-sm font-semibold transition-colors hover:bg-muted"
    >
      {language === "zh" ? "EN" : "中文"}
    </button>
  );
}
