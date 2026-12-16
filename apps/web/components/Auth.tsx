"use client";

import { showErrorDialog } from "@/components/GlobalErrorDialog";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Button } from "@workspace/ui/components/button";
import SiteHeader from "@/components/SiteHeader";
import { useLanguage } from "@/components/language-provider";

export default function Auth({ type }: { type: "signin" | "signup" }) {
  const router = useRouter();
  const { t, language } = useLanguage();
  const { data: session } = authClient.useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [legalAccepted, setLegalAccepted] = useState(false);
  const [termsOfServiceUrl, setTermsOfServiceUrl] = useState("");
  const [privacyPolicyUrl, setPrivacyPolicyUrl] = useState("");
  const [termsContent, setTermsContent] = useState("");
  const [privacyContent, setPrivacyContent] = useState("");
  const [legalDialog, setLegalDialog] = useState<"terms" | "privacy" | null>(null);

  useEffect(() => {
    if (session) router.push("/workspace");
  }, [session, router]);

  useEffect(() => {
    let active = true;
    fetch(`/api/site-settings?lang=${language}`, { cache: "no-store" })
      .then(response => response.ok ? response.json() : null)
      .then(settings => {
        if (!active) return;
        const siteName = settings?.siteName?.trim() || "Nobe";
        const page = {
          zh: type === "signin" ? "登录" : "注册",
          en: type === "signin" ? "Sign in" : "Sign up",
          ja: type === "signin" ? "ログイン" : "新規登録",
          ko: type === "signin" ? "로그인" : "회원가입",
          fr: type === "signin" ? "Connexion" : "Inscription",
          de: type === "signin" ? "Anmelden" : "Registrieren",
        }[language];
        document.title = `${page} - ${siteName}`;
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, [language, type]);

  useEffect(() => {
    if (!legalDialog) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLegalDialog(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [legalDialog]);

  useEffect(() => {
    fetch("/api/site-settings", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((settings) => {
        if (!settings) return;
        setTermsOfServiceUrl(typeof settings.termsOfServiceUrl === "string" ? settings.termsOfServiceUrl : "");
        setPrivacyPolicyUrl(typeof settings.privacyPolicyUrl === "string" ? settings.privacyPolicyUrl : "");
        setTermsContent(typeof settings.termsOfServiceContent === "string" ? settings.termsOfServiceContent : "");
        setPrivacyContent(typeof settings.privacyPolicyContent === "string" ? settings.privacyPolicyContent : "");
      })
      .catch((error) => console.error("Unable to load legal policy links:", error));
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (type === "signup" && !legalAccepted) {
      setError(t("legalRequired"));
      return;
    }
    setLoading(true);
    setError("");
    try {
      if (type === "signup") {
        const result = await authClient.signUp.email({
          name: name.trim(),
          email: email.trim(),
          password,
          callbackURL: "/workspace",
        });
        if (result.error) throw new Error(result.error.message || t("authError"));
        const referralCode = new URLSearchParams(window.location.search).get("ref");
        if (referralCode) {
          const referralResponse = await fetch("/api/referrals", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code: referralCode }),
          });
          if (!referralResponse.ok) console.warn("Referral code could not be applied.");
        }
      } else {
        const result = await authClient.signIn.email({
          email: email.trim(),
          password,
          callbackURL: "/workspace",
        });
        if (result.error) throw new Error(result.error.message || t("authError"));
      }
      router.push("/workspace");
      router.refresh();
    } catch (err) {
      console.error("Email authentication failed:", err);
      showErrorDialog(err instanceof Error ? err.message : t("authError"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <SiteHeader />
      <main className="relative flex min-h-[calc(100vh-64px)] w-full flex-col items-center justify-center gap-6 px-4 py-10">
        <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>{type === "signin" ? t("signInTitle") : t("createAccount")}</CardTitle>
          <CardDescription>{type === "signin" ? t("welcomeBack") : t("joinToday")}</CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {type === "signup" && (
              <label className="flex flex-col gap-2 text-sm font-medium">
                {t("name")}
                <input
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  maxLength={80}
                  className="h-11 rounded-md border bg-background px-3 text-base font-normal outline-none focus:ring-2 focus:ring-ring"
                />
              </label>
            )}
            <label className="flex flex-col gap-2 text-sm font-medium">
              {t("email")}
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                maxLength={254}
                className="h-11 rounded-md border bg-background px-3 text-base font-normal outline-none focus:ring-2 focus:ring-ring"
              />
            </label>
            <label className="flex flex-col gap-2 text-sm font-medium">
              {t("password")}
              <input
                type="password"
                autoComplete={type === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={8}
                maxLength={128}
                className="h-11 rounded-md border bg-background px-3 text-base font-normal outline-none focus:ring-2 focus:ring-ring"
              />
              {type === "signup" && <span className="text-xs text-muted-foreground">{t("passwordHint")}</span>}
            </label>

            {type === "signup" && (
              <label className="flex items-start gap-2 text-sm leading-6 text-muted-foreground">
                <input
                  type="checkbox"
                  required
                  checked={legalAccepted}
                  onChange={(event) => setLegalAccepted(event.target.checked)}
                  className="mt-1 size-4 shrink-0 accent-foreground"
                />
                <span>
                  {t("legalAgree")}
                  <button type="button" onClick={() => setLegalDialog("terms")} className="mx-1 font-medium text-foreground underline underline-offset-4">{t("legalTerms")}</button>
                  {t("legalAnd")}
                  <button type="button" onClick={() => setLegalDialog("privacy")} className="ml-1 font-medium text-foreground underline underline-offset-4">{t("privacyPolicy")}</button>
                </span>
              </label>
            )}

            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? t("processing") : type === "signin" ? t("submitSignIn") : t("submitSignUp")}
            </Button>
          </form>
        </CardContent>

        <CardFooter>
          {type === "signin" ? (
            <p>{t("noAccount")}{" "}<Link href="/signup" className="underline hover:cursor-pointer">{t("signUp")}</Link></p>
          ) : (
            <p>{t("alreadyAccount")}{" "}<Link href="/signin" className="underline hover:cursor-pointer">{t("signIn")}</Link></p>
          )}
        </CardFooter>
      </Card>
      </main>
      {legalDialog && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-3 sm:p-6"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setLegalDialog(null); }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="legal-dialog-title"
            className="flex max-h-[min(82dvh,760px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border bg-background shadow-2xl"
          >
            <header className="flex shrink-0 items-center justify-between gap-4 border-b px-5 py-4 sm:px-6">
              <h2 id="legal-dialog-title" className="text-lg font-semibold">
                {legalDialog === "terms" ? t("legalTerms") : t("privacyPolicy")}
              </h2>
              <button
                type="button"
                onClick={() => setLegalDialog(null)}
                aria-label={t("close") || "Close"}
                className="flex size-9 shrink-0 items-center justify-center rounded-full text-xl text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                ×
              </button>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 text-sm leading-7 text-foreground sm:px-6">
              {((legalDialog === "terms" ? termsContent : privacyContent).trim()) ? (
                <div className="whitespace-pre-wrap break-words">
                  {legalDialog === "terms" ? termsContent : privacyContent}
                </div>
              ) : (legalDialog === "terms" ? termsOfServiceUrl : privacyPolicyUrl) ? (
                <p>
                  {language === "zh" ? "请通过以下链接查看完整内容：" : "View the full policy using the link below:"}{" "}
                  <a
                    href={legalDialog === "terms" ? termsOfServiceUrl : privacyPolicyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-primary underline underline-offset-4"
                  >
                    {legalDialog === "terms" ? t("legalTerms") : t("privacyPolicy")}
                  </a>
                </p>
              ) : (
                <p className="text-muted-foreground">
                  {language === "zh" ? "暂未配置相关内容，请联系网站管理员。" : "This content has not been configured yet. Please contact the site administrator."}
                </p>
              )}
            </div>
            <footer className="flex shrink-0 justify-end border-t px-5 py-4 sm:px-6">
              <Button type="button" onClick={() => setLegalDialog(null)}>
                {language === "zh" ? "我知道了" : "Close"}
              </Button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}
