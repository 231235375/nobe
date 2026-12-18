"use client";

import { useState } from "react";
import { IconLanguage } from "@tabler/icons-react";
import { useLanguage, type Language } from "@/components/language-provider";

const languages: { code: Language; label: string; nativeName: string }[] = [
  { code: "zh", label: "简体中文", nativeName: "中文" },
  { code: "en", label: "English", nativeName: "English" },
  { code: "ja", label: "日本語", nativeName: "日本語" },
  { code: "ko", label: "한국어", nativeName: "한국어" },
  { code: "fr", label: "Français", nativeName: "Français" },
  { code: "de", label: "Deutsch", nativeName: "Deutsch" },
];

export default function LanguageToggle() {
  const { language, setLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const current = languages.find((item) => item.code === language) ?? languages[0]!;

  return (
    <div
      className="relative inline-flex h-9 items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={({ zh: "切换语言", en: "Select language", ja: "言語を選択", ko: "언어 선택", fr: "Choisir la langue", de: "Sprache auswählen" })[language]}
        onClick={() => setOpen((value) => !value)}
        onFocus={() => setOpen(true)}
        className="inline-flex h-9 items-center gap-2 rounded-xl border border-border/70 bg-background px-3 text-sm font-medium text-foreground shadow-sm transition-colors hover:border-border hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <IconLanguage aria-hidden="true" size={19} stroke={1.8} />
        <span>{current.label}</span>
        <svg aria-hidden="true" viewBox="0 0 12 12" className={`h-3 w-3 transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="m2 4 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div
          role="menu"
          aria-label={({ zh: "语言", en: "Language", ja: "言語", ko: "언어", fr: "Langue", de: "Sprache" })[language]}
          className="absolute right-0 top-full z-[100] min-w-36 rounded-xl border bg-background p-1 pt-2 shadow-lg"
        >
          {languages.map((item) => (
            <button
              key={item.code}
              type="button"
              role="menuitem"
              aria-current={language === item.code ? "true" : undefined}
              onClick={(event) => {
                setLanguage(item.code);
                setOpen(false);
                event.currentTarget.blur();
              }}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-muted ${language === item.code ? "font-semibold text-foreground" : "text-muted-foreground"}`}
            >
              <span>{item.label}</span>
              {language === item.code && <span aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
