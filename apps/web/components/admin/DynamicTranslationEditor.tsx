"use client";

import { useState } from "react";
import { useLanguage } from "@/components/language-provider";

export type DynamicTranslations = Record<string, Partial<Record<"zh" | "en" | "ja" | "ko" | "fr" | "de", string>>>;

const locales = [
  ["zh", "简体中文"], ["en", "English"], ["ja", "日本語"],
  ["ko", "한국어"], ["fr", "Français"], ["de", "Deutsch"],
] as const;

export default function DynamicTranslationEditor({
  value,
  onChange,
  fields,
  source,
  title = "多语言内容",
}: {
  value: DynamicTranslations;
  onChange: (value: DynamicTranslations) => void;
  fields: { key: string; label: string; multiline?: boolean }[];
  source: Record<string, string>;
  title?: string;
}) {
  const { language } = useLanguage();
  const [locale, setLocale] = useState<(typeof locales)[number][0]>("en");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const copy = {
    zh: { hint: "自动翻译使用 Google 翻译，原文会发送至该服务。只生成空白语言版本；已有译文不会覆盖。清空某个译文后可重新生成。", translate: "自动翻译缺失内容", working: "正在翻译…", done: "自动翻译完成", none: "没有需要生成的空白译文", failed: "部分内容翻译失败，可稍后重试。", error: "自动翻译暂时不可用，请稍后重试。" },
    en: { hint: "Uses Google Translate; source text is sent to that service. Only missing translations are generated; clear a field to regenerate it.", translate: "Auto-translate missing", working: "Translating…", done: "Automatic translation completed", none: "There are no empty translations to generate", failed: "Some fields could not be translated. Try again later.", error: "Automatic translation is temporarily unavailable." },
    ja: { hint: "Google 翻訳を使用し、原文を同サービスに送信します。未入力の言語だけを翻訳し、既存の訳文は保持されます。再生成するには入力欄を空にしてください。", translate: "未翻訳分を自動翻訳", working: "翻訳中…", done: "自動翻訳が完了しました", none: "生成が必要な空欄はありません", failed: "一部を翻訳できませんでした。後でもう一度お試しください。", error: "自動翻訳は一時的に利用できません。" },
    ko: { hint: "Google 번역을 사용하며 원문이 해당 서비스로 전송됩니다. 비어 있는 언어만 번역하고 기존 번역은 유지합니다. 다시 생성하려면 해당 입력란을 비우세요.", translate: "누락된 내용 자동 번역", working: "번역 중…", done: "자동 번역이 완료되었습니다", none: "생성할 빈 번역이 없습니다", failed: "일부 항목을 번역하지 못했습니다. 나중에 다시 시도하세요.", error: "자동 번역을 일시적으로 사용할 수 없습니다." },
    fr: { hint: "Utilise Google Traduction ; le texte source est transmis à ce service. Seules les traductions manquantes sont générées ; videz un champ pour le régénérer.", translate: "Traduire automatiquement les champs vides", working: "Traduction…", done: "Traduction automatique terminée", none: "Aucune traduction vide à générer", failed: "Certains champs n’ont pas pu être traduits. Réessayez plus tard.", error: "La traduction automatique est temporairement indisponible." },
    de: { hint: "Verwendet Google Übersetzer; der Quelltext wird an diesen Dienst gesendet. Nur fehlende Übersetzungen werden erstellt; zum Neuerstellen ein Feld leeren.", translate: "Fehlende Inhalte automatisch übersetzen", working: "Übersetzung läuft…", done: "Automatische Übersetzung abgeschlossen", none: "Keine leeren Übersetzungen vorhanden", failed: "Einige Inhalte konnten nicht übersetzt werden. Bitte später erneut versuchen.", error: "Die automatische Übersetzung ist vorübergehend nicht verfügbar." },
  }[language];
  function update(field: string, text: string) {
    const next: DynamicTranslations = { ...value, [field]: { ...(value[field] || {}), [locale]: text } };
    let metadata: Record<string, string> = {};
    try { metadata = JSON.parse(value.__auto?.[locale] || "{}"); } catch { metadata = {}; }
    delete metadata[field];
    const auto = { ...(value.__auto || {}) };
    if (Object.keys(metadata).length) auto[locale] = JSON.stringify(metadata);
    else delete auto[locale];
    if (Object.keys(auto).length) next.__auto = auto;
    else delete next.__auto;
    onChange(next);
  }
  async function autoTranslate() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source, translations: value }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Translation failed");
      onChange(result.translations || value);
      setMessage(result.failed?.length ? copy.failed : result.generated ? copy.done : copy.none);
    } catch {
      setMessage(copy.error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="md:col-span-2 rounded-xl border border-border/70 bg-muted/20 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{copy.hint}</p>
        </div>
        <div className="flex items-center gap-2">
          <select value={locale} onChange={event => setLocale(event.target.value as typeof locale)} className="h-9 rounded-lg border bg-background px-3 text-sm">
            {locales.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </select>
          <button type="button" disabled={busy} onClick={() => void autoTranslate()} className="h-9 rounded-lg bg-sky-600 px-3 text-sm font-medium text-white disabled:opacity-50">
            {busy ? copy.working : copy.translate}
          </button>
        </div>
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
      {message && <p role="status" className="mt-3 text-xs text-muted-foreground">{message}</p>}
    </section>
  );
}
