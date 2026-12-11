"use client";

import { useLanguage, type Language } from "@/components/language-provider";

const languages: { code: Language; label: string; nativeName: string }[] = [
  { code: "zh", label: "简体中文", nativeName: "中文" },
  { code: "en", label: "English", nativeName: "EN" },
  { code: "ja", label: "日本語", nativeName: "日本語" },
  { code: "ko", label: "한국어", nativeName: "한국어" },
  { code: "fr", label: "Français", nativeName: "FR" },
  { code: "de", label: "Deutsch", nativeName: "DE" },
];

export default function LanguageToggle() {
  const { language, setLanguage } = useLanguage();
  const current = languages.find((item) => item.code === language) ?? languages[0]!;

  return (
    <div className="group relative inline-flex h-9 items-center">
      <button
        type="button"
        aria-haspopup="menu"
        aria-label="Select language"
        className="inline-flex h-9 items-center gap-2 rounded-full border px-3 text-sm font-semibold transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span>{current.nativeName}</span>
        <svg aria-hidden="true" viewBox="0 0 12 12" className="h-3 w-3 transition-transform group-hover:rotate-180 group-focus-within:rotate-180">
          <path d="m2 4 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div
        role="menu"
        aria-label="Language"
        className="invisible absolute right-0 top-full z-[100] min-w-36 translate-y-1 rounded-xl border bg-background p-1 opacity-0 shadow-lg transition-all duration-150 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100"
      >
        {languages.map((item) => (
          <button
            key={item.code}
            type="button"
            role="menuitem"
            aria-current={language === item.code ? "true" : undefined}
            onClick={() => setLanguage(item.code)}
            className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-muted ${language === item.code ? "font-semibold text-foreground" : "text-muted-foreground"}`}
          >
            <span>{item.label}</span>
            {language === item.code && <span aria-hidden="true">✓</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
