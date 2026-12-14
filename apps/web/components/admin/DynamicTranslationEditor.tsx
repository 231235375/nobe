"use client";

import { useState } from "react";

export type DynamicTranslations = Record<string, Partial<Record<"zh" | "en" | "ja" | "ko" | "fr" | "de", string>>>;

const locales = [
  ["zh", "简体中文"], ["en", "English"], ["ja", "日本語"],
  ["ko", "한국어"], ["fr", "Français"], ["de", "Deutsch"],
] as const;

export default function DynamicTranslationEditor({
  value,
  onChange,
  fields,
  title = "多语言内容",
}: {
  value: DynamicTranslations;
  onChange: (value: DynamicTranslations) => void;
  fields: { key: string; label: string; multiline?: boolean }[];
  title?: string;
}) {
  const [locale, setLocale] = useState<(typeof locales)[number][0]>("en");
  function update(field: string, text: string) {
    onChange({ ...value, [field]: { ...(value[field] || {}), [locale]: text } });
  }
  return (
    <section className="md:col-span-2 rounded-xl border border-border/70 bg-muted/20 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          <p className="mt-1 text-xs text-muted-foreground">为不同语言填写对应文案；留空时自动显示默认内容。</p>
        </div>
        <select value={locale} onChange={event => setLocale(event.target.value as typeof locale)} className="h-9 rounded-lg border bg-background px-3 text-sm">
          {locales.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
        </select>
      </div>
      <div className="grid gap-3">
        {fields.map(field => (
          <label key={field.key} className="block text-sm">
            <span className="mb-1 block text-muted-foreground">{field.label}</span>
            {field.multiline ? (
              <textarea rows={3} value={value[field.key]?.[locale] || ""} onChange={event => update(field.key, event.target.value)} className="w-full rounded-lg border bg-background px-3 py-2 text-sm" />
            ) : (
              <input value={value[field.key]?.[locale] || ""} onChange={event => update(field.key, event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm" />
            )}
          </label>
        ))}
      </div>
    </section>
  );
}
