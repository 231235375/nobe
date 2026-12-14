export const supportedContentLocales = ["zh", "en", "ja", "ko", "fr", "de"] as const;
export type ContentLocale = (typeof supportedContentLocales)[number];

export type LocalizedFields = Record<string, Partial<Record<ContentLocale, string>>>;

export function normalizeContentLocale(value: string | null | undefined): ContentLocale {
  return supportedContentLocales.includes(value as ContentLocale) ? (value as ContentLocale) : "zh";
}

export function parseLocalizedFields(value: string | null | undefined): LocalizedFields {
  if (!value) return {};
  try {
    const parsed = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as LocalizedFields;
  } catch {
    return {};
  }
}

export function localizedValue(
  fallback: string,
  translations: LocalizedFields,
  field: string,
  locale: ContentLocale,
): string {
  if (locale === "zh") return fallback;
  const translated = translations[field]?.[locale];
  return typeof translated === "string" && translated.trim() ? translated : fallback;
}

export function sanitizeLocalizedFields(value: unknown): LocalizedFields {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const output: LocalizedFields = {};
  for (const [field, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const values: Partial<Record<ContentLocale, string>> = {};
    for (const locale of supportedContentLocales) {
      const text = (raw as Record<string, unknown>)[locale];
      if (typeof text === "string") values[locale] = text.trim().slice(0, 5000);
    }
    if (Object.keys(values).length) output[field] = values;
  }
  return output;
}
export function mergeLocalizedFields(existing: unknown, incoming: unknown, fields: readonly string[]): LocalizedFields {
  const output = sanitizeLocalizedFields(existing);
  if (incoming === null || incoming === undefined) return output;
  const next = sanitizeLocalizedFields(incoming);
  for (const field of fields) {
    if (next[field]) output[field] = next[field]!;
    else delete output[field];
  }

  const parseAuto = (value: string | undefined): Record<string, string> => {
    if (!value) return {};
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as Record<string, string> : {};
    } catch {
      return {};
    }
  };
  for (const locale of supportedContentLocales) {
    const currentAuto = parseAuto(output.__auto?.[locale]);
    const incomingAuto = parseAuto(next.__auto?.[locale]);
    for (const field of fields) {
      if (typeof incomingAuto[field] === "string") currentAuto[field] = incomingAuto[field];
      else delete currentAuto[field];
    }
    const auto = { ...(output.__auto || {}) };
    if (Object.keys(currentAuto).length) auto[locale] = JSON.stringify(currentAuto);
    else delete auto[locale];
    if (Object.keys(auto).length) output.__auto = auto;
    else delete output.__auto;
  }
  return output;
}
