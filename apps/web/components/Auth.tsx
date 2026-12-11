"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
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
import LanguageToggle from "@/components/LanguageToggle";
import { useLanguage } from "@/components/language-provider";

export default function Auth({ type }: { type: "signin" | "signup" }) {
  const router = useRouter();
  const { t } = useLanguage();
  const { data: session } = authClient.useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (session) router.push("/app");
  }, [session, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (type === "signup") {
        const result = await authClient.signUp.email({
          name: name.trim(),
          email: email.trim(),
          password,
          callbackURL: "/app",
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
          callbackURL: "/app",
        });
        if (result.error) throw new Error(result.error.message || t("authError"));
      }
      router.push("/app");
      router.refresh();
    } catch (err) {
      console.error("Email authentication failed:", err);
      setError(err instanceof Error ? err.message : t("authError"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex flex-col justify-center items-center gap-6 min-h-screen w-full px-4 py-10">
      <div className="absolute right-5 top-5"><LanguageToggle /></div>
      <Link href="/" className="flex items-center gap-2 hover:opacity-90">
        <Image src="/logo.png" alt="Nobe" width={28} height={28} />
        <h1 className="text-2xl font-bold">Nobe</h1>
      </Link>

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
  );
}
