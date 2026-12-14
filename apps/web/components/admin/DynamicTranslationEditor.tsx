"use client";

import { useEffect, useRef, useState } from "react";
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
  const labels: Record<string, Record<string, string>> = {
    en: {
      "多语言内容":"Multilingual content","导航名称翻译":"Navigation translations","友情链接名称翻译":"Friend link translations","套餐多语言版本":"Package translations","公告多语言版本":"Announcement translations","API 卡片与工作台文案多语言版本":"API cards and workspace copy translations","网站动态内容多语言版本":"Website content translations",
      "导航名称":"Navigation label","友情链接名称":"Friend link name","公告标题":"Announcement title","公告正文":"Announcement content","按钮文字":"Button text","套餐名称":"Package name","套餐说明":"Package description","Bria API 名称":"Bria API name","Bria 功能描述":"Bria description","Nano Banana API 名称":"Nano Banana API name","Nano Banana 功能描述":"Nano Banana description","工作台上传提示":"Workspace upload hint","工作台介绍":"Workspace introduction","网站名称":"Website name","网站介绍":"Website description","SEO 关键词":"SEO keywords","页脚内容":"Footer content"
    },
    ja: {
      "多语言内容":"多言語コンテンツ","导航名称翻译":"ナビゲーションの翻訳","友情链接名称翻译":"リンク名の翻訳","套餐多语言版本":"パッケージの翻訳","公告多语言版本":"お知らせの翻訳","API 卡片与工作台文案多语言版本":"APIカードとワークスペース文言の翻訳","网站动态内容多语言版本":"サイトコンテンツの翻訳",
      "导航名称":"ナビゲーション名","友情链接名称":"リンク名","公告标题":"お知らせのタイトル","公告正文":"お知らせ本文","按钮文字":"ボタンの文字","套餐名称":"パッケージ名","套餐说明":"パッケージ説明","Bria API 名称":"Bria API名","Bria 功能描述":"Briaの説明","Nano Banana API 名称":"Nano Banana API名","Nano Banana 功能描述":"Nano Bananaの説明","工作台上传提示":"ワークスペースのアップロード案内","工作台介绍":"ワークスペース紹介","网站名称":"サイト名","网站介绍":"サイト紹介","SEO 关键词":"SEOキーワード","页脚内容":"フッター内容"
    },
    ko: {
      "多语言内容":"다국어 콘텐츠","导航名称翻译":"내비게이션 번역","友情链接名称翻译":"친구 링크 번역","套餐多语言版本":"패키지 번역","公告多语言版本":"공지 번역","API 卡片与工作台文案多语言版本":"API 카드 및 작업 공간 문구 번역","网站动态内容多语言版本":"웹사이트 콘텐츠 번역",
      "导航名称":"내비게이션 이름","友情链接名称":"친구 링크 이름","公告标题":"공지 제목","公告正文":"공지 내용","按钮文字":"버튼 텍스트","套餐名称":"패키지 이름","套餐说明":"패키지 설명","Bria API 名称":"Bria API 이름","Bria 功能描述":"Bria 설명","Nano Banana API 名称":"Nano Banana API 이름","Nano Banana 功能描述":"Nano Banana 설명","工作台上传提示":"작업 공간 업로드 안내","工作台介绍":"작업 공간 소개","网站名称":"웹사이트 이름","网站介绍":"웹사이트 소개","SEO 关键词":"SEO 키워드","页脚内容":"푸터 내용"
    },
    fr: {
      "多语言内容":"Contenu multilingue","导航名称翻译":"Traductions de navigation","友情链接名称翻译":"Traductions des liens partenaires","套餐多语言版本":"Traductions des forfaits","公告多语言版本":"Traductions des annonces","API 卡片与工作台文案多语言版本":"Traductions des cartes API et de l’espace de travail","网站动态内容多语言版本":"Traductions du contenu du site",
      "导航名称":"Libellé de navigation","友情链接名称":"Nom du lien partenaire","公告标题":"Titre de l’annonce","公告正文":"Contenu de l’annonce","按钮文字":"Texte du bouton","套餐名称":"Nom du forfait","套餐说明":"Description du forfait","Bria API 名称":"Nom de l’API Bria","Bria 功能描述":"Description de Bria","Nano Banana API 名称":"Nom de l’API Nano Banana","Nano Banana 功能描述":"Description de Nano Banana","工作台上传提示":"Aide au téléversement","工作台介绍":"Présentation de l’espace de travail","网站名称":"Nom du site","网站介绍":"Présentation du site","SEO 关键词":"Mots-clés SEO","页脚内容":"Contenu du pied de page"
    },
    de: {
      "多语言内容":"Mehrsprachige Inhalte","导航名称翻译":"Navigation übersetzen","友情链接名称翻译":"Partnerlinks übersetzen","套餐多语言版本":"Paketübersetzungen","公告多语言版本":"Ankündigungen übersetzen","API 卡片与工作台文案多语言版本":"API-Karten und Arbeitsbereichstexte übersetzen","网站动态内容多语言版本":"Website-Inhalte übersetzen",
      "导航名称":"Navigationsname","友情链接名称":"Partnerlink-Name","公告标题":"Ankündigungstitel","公告正文":"Ankündigungstext","按钮文字":"Schaltflächentext","套餐名称":"Paketname","套餐说明":"Paketbeschreibung","Bria API 名称":"Bria-API-Name","Bria 功能描述":"Bria-Beschreibung","Nano Banana API 名称":"Nano-Banana-API-Name","Nano Banana 功能描述":"Nano-Banana-Beschreibung","工作台上传提示":"Upload-Hinweis für den Arbeitsbereich","工作台介绍":"Einführung in den Arbeitsbereich","网站名称":"Website-Name","网站介绍":"Website-Beschreibung","SEO 关键词":"SEO-Keywords","页脚内容":"Footer-Inhalt"
    }
  };
  const localizedLabel = (value: string) => language === "zh" ? value : labels[language]?.[value] || value;
  const [locale, setLocale] = useState<(typeof locales)[number][0]>("en");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [manualRevision, setManualRevision] = useState(0);
  const requestVersionRef = useRef(0);
  const copy = {
    zh: { hint: "自动翻译使用 Google 翻译，原文会发送至该服务。中文原文请在上方主表单编辑。停止输入后会自动生成缺失译文；手动修改过的译文不会覆盖。也可点击按钮重新尝试。", translate: "自动翻译缺失内容", working: "正在翻译…", done: "自动翻译完成", none: "没有需要生成的空白译文", failed: "部分内容翻译失败，可稍后重试。", error: "自动翻译暂时不可用，请稍后重试。" },
    en: { hint: "Uses Google Translate; source text is sent to that service. Edit the Chinese source in the main form above. Missing translations are generated automatically after you stop typing; manual translations are preserved. Use the button to retry if needed.", translate: "Auto-translate missing", working: "Translating…", done: "Automatic translation completed", none: "There are no empty translations to generate", failed: "Some fields could not be translated. Try again later.", error: "Automatic translation is temporarily unavailable." },
    ja: { hint: "Google 翻訳を使用し、原文を同サービスに送信します。中国語の原文は上のメインフォームで編集してください。入力を止めると不足している訳文が自動生成され、手動編集した訳文は保持されます。必要に応じてボタンから再試行できます。", translate: "未翻訳分を自動翻訳", working: "翻訳中…", done: "自動翻訳が完了しました", none: "生成が必要な空欄はありません", failed: "一部を翻訳できませんでした。後でもう一度お試しください。", error: "自動翻訳は一時的に利用できません。" },
    ko: { hint: "Google 번역을 사용하며 원문이 해당 서비스로 전송됩니다. 중국어 원문은 위의 기본 양식에서 편집하세요. 입력을 멈추면 누락된 번역이 자동 생성되며 직접 수정한 번역은 유지됩니다. 필요하면 버튼을 눌러 다시 시도할 수 있습니다.", translate: "누락된 내용 자동 번역", working: "번역 중…", done: "자동 번역이 완료되었습니다", none: "생성할 빈 번역이 없습니다", failed: "일부 항목을 번역하지 못했습니다. 나중에 다시 시도하세요.", error: "자동 번역을 일시적으로 사용할 수 없습니다." },
    fr: { hint: "Utilise Google Traduction ; le texte source est transmis à ce service. Modifiez le texte chinois dans le formulaire principal ci-dessus. Les traductions manquantes sont générées automatiquement après la saisie ; les traductions manuelles sont conservées. Utilisez le bouton pour réessayer si nécessaire.", translate: "Traduire automatiquement les champs vides", working: "Traduction…", done: "Traduction automatique terminée", none: "Aucune traduction vide à générer", failed: "Certains champs n’ont pas pu être traduits. Réessayez plus tard.", error: "La traduction automatique est temporairement indisponible." },
    de: { hint: "Verwendet Google Übersetzer; der Quelltext wird an diesen Dienst gesendet. Bearbeiten Sie den chinesischen Originaltext im Hauptformular oben. Fehlende Übersetzungen werden nach einer kurzen Eingabepause automatisch erstellt; manuelle Übersetzungen bleiben erhalten. Bei Bedarf können Sie die Schaltfläche erneut verwenden.", translate: "Fehlende Inhalte automatisch übersetzen", working: "Übersetzung läuft…", done: "Automatische Übersetzung abgeschlossen", none: "Keine leeren Übersetzungen vorhanden", failed: "Einige Inhalte konnten nicht übersetzt werden. Bitte später erneut versuchen.", error: "Die automatische Übersetzung ist vorübergehend nicht verfügbar." },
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
    setManualRevision(revision => revision + 1);
  }
  async function autoTranslate() {
    const requestVersion = ++requestVersionRef.current;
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
      if (requestVersion !== requestVersionRef.current) return;
      onChange(result.translations || value);
      setMessage(result.failed?.length ? copy.failed : result.generated ? copy.done : copy.none);
    } catch {
      if (requestVersion === requestVersionRef.current) setMessage(copy.error);
    } finally {
      if (requestVersion === requestVersionRef.current) setBusy(false);
    }
  }
  const sourceSignature = JSON.stringify(source);
  const autoTranslateRef = useRef(autoTranslate);
  const autoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  autoTranslateRef.current = autoTranslate;

  useEffect(() => {
    requestVersionRef.current += 1;
    if (autoTimerRef.current) clearTimeout(autoTimerRef.current);
    if (!Object.values(source).some(text => typeof text === "string" && text.trim())) { setBusy(false); return; }
    autoTimerRef.current = setTimeout(() => { void autoTranslateRef.current(); }, 900);
    return () => { requestVersionRef.current += 1; if (autoTimerRef.current) clearTimeout(autoTimerRef.current); };
  }, [sourceSignature, manualRevision]);

  return (
    <section className="md:col-span-2 rounded-xl border border-border/70 bg-muted/20 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">{localizedLabel(title)}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{copy.hint}</p>
        </div>
        <div className="flex items-center gap-2">
          <select value={locale} onChange={event => setLocale(event.target.value as typeof locale)} className="h-9 rounded-lg border bg-background px-3 text-sm">
            {locales.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </select>
          <button type="button" disabled={busy} onClick={() => { if (autoTimerRef.current) clearTimeout(autoTimerRef.current); void autoTranslate(); }} className="h-9 rounded-lg bg-sky-600 px-3 text-sm font-medium text-white disabled:opacity-50">
            {busy ? copy.working : copy.translate}
          </button>
        </div>
      </div>
      <div className="grid gap-3">
        {fields.map(field => (
          <label key={field.key} className="block text-sm">
            <span className="mb-1 block text-muted-foreground">{localizedLabel(field.label)}</span>
            {field.multiline ? (
              <textarea rows={3} value={locale === "zh" ? source[field.key] || "" : value[field.key]?.[locale] || ""} disabled={locale === "zh"} onChange={event => update(field.key, event.target.value)} className="w-full rounded-lg border bg-background px-3 py-2 text-sm disabled:opacity-70" />
            ) : (
              <input value={locale === "zh" ? source[field.key] || "" : value[field.key]?.[locale] || ""} disabled={locale === "zh"} onChange={event => update(field.key, event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm disabled:opacity-70" />
            )}
          </label>
        ))}
      </div>
      {message && <p role="status" className="mt-3 text-xs text-muted-foreground">{message}</p>}
    </section>
  );
}
