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
  const [hasTermsContent, setHasTermsContent] = useState(false);
  const [hasPrivacyContent, setHasPrivacyContent] = useState(false);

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
    fetch("/api/site-settings", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((settings) => {
        if (!settings) return;
        setTermsOfServiceUrl(typeof settings.termsOfServiceUrl === "string" ? settings.termsOfServiceUrl : "");
        setPrivacyPolicyUrl(typeof settings.privacyPolicyUrl === "string" ? settings.privacyPolicyUrl : "");
        setHasTermsContent(typeof settings.termsOfServiceContent === "string" && settings.termsOfServiceContent.trim().length > 0);
        setHasPrivacyContent(typeof settings.privacyPolicyContent === "string" && settings.privacyPolicyContent.trim().length > 0);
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
                  {(termsOfServiceUrl || hasTermsContent) ? <Link href={termsOfServiceUrl || "/terms"} target="_blank" rel="noopener noreferrer" className="mx-1 font-medium text-foreground underline underline-offset-4">{t("legalTerms")}</Link> : <span className="mx-1 font-medium text-foreground">{t("legalTerms")}</span>}
                  {t("legalAnd")}
                  {(privacyPolicyUrl || hasPrivacyContent) ? <Link href={privacyPolicyUrl || "/privacy"} target="_blank" rel="noopener noreferrer" className="ml-1 font-medium text-foreground underline underline-offset-4">{t("privacyPolicy")}</Link> : <span className="ml-1 font-medium text-foreground">{t("privacyPolicy")}</span>}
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
    </>
  );
}
