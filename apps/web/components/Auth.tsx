"use client";

import { useEffect, useState } from "react";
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
import Google from "@/assets/Google";
import GitHub from "@/assets/GitHub";
import LanguageToggle from "@/components/LanguageToggle";
import { useLanguage } from "@/components/language-provider";

export default function Auth({ type }: { type: "signin" | "signup" }) {
  const router = useRouter();
  const { t } = useLanguage();

  const { data: session, isPending } = authClient.useSession();

  const [stateGoogle, setStateGoogle] = useState<
    "loading" | "idle" | "processing" | "done" | "error"
  >("idle");
  const [stateGitHub, setStateGitHub] = useState<
    "loading" | "idle" | "processing" | "done" | "error"
  >("idle");

  const buttonStateGoogle = isPending ? "loading" : stateGoogle;
  const buttonStateGitHub = isPending ? "loading" : stateGitHub;

  const isAnyLoading =
    isPending ||
    stateGitHub === "processing" ||
    stateGitHub === "done" ||
    stateGoogle === "processing" ||
    stateGoogle === "done";

  useEffect(() => {
    if (session) {
      console.log("User session:", session);
      router.push("/app");
    }
  }, [session, router]);

  async function handleGoogleAuth() {
    await authClient.signIn.social(
      {
        provider: "google",
        callbackURL: "/app",
      },
      {
        onRequest() {
          setStateGoogle("processing");
        },
        onSuccess() {
          setStateGoogle("done");
        },
        onError(err) {
          console.error("Google authentication error:", err);
          setStateGoogle("error");
        },
      }
    );
  }

  async function handleGitHubAuth() {
    await authClient.signIn.social(
      {
        provider: "github",
        callbackURL: "/app",
      },
      {
        onRequest() {
          setStateGitHub("processing");
        },
        onSuccess() {
          setStateGitHub("done");
        },
        onError(err) {
          console.error("GitHub authentication error:", err);
          setStateGitHub("error");
        },
      }
    );
  }

  return (
    <main className="relative flex flex-col justify-center items-center gap-6 h-screen w-full">
      <div className="absolute right-5 top-5"><LanguageToggle /></div>
      <Link
        href="/"
        className="flex justify-between items-center gap-2 hover:opacity-90"
      >
        <Image src="/logo.png" alt="NoBG" width={28} height={28} />
        <h1 className="text-2xl font-bold">NoBG</h1>
      </Link>

      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            {type === "signin"
              ? t("signInTitle")
              : t("createAccount")}
          </CardTitle>
          <CardDescription>
            {type === "signin"
              ? t("welcomeBack")
              : t("joinToday")}
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col justify-center items-center gap-4 my-4">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="flex items-center justify-center gap-2 w-full cursor-pointer"
            onClick={handleGoogleAuth}
            disabled={isAnyLoading}
          >
            <Google />
            <span>
              {buttonStateGoogle === "loading" && t("loading")}
              {buttonStateGoogle === "idle" &&
                (type === "signin"
                  ? t("signInGoogle")
                  : t("signUpGoogle"))}
              {buttonStateGoogle === "processing" &&
                (type === "signin"
                  ? t("signingInGoogle")
                  : t("signingUpGoogle"))}
              {buttonStateGoogle === "done" &&
                (type === "signin"
                  ? t("authSuccess")
                  : t("authSuccess"))}
              {buttonStateGoogle === "error" &&
                (type === "signin"
                  ? t("authError")
                  : t("authError"))}
            </span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="lg"
            className="flex items-center justify-center gap-2 w-full cursor-pointer"
            onClick={handleGitHubAuth}
            disabled={isAnyLoading}
          >
            <GitHub />
            <span>
              {buttonStateGitHub === "loading" && t("loading")}
              {buttonStateGitHub === "idle" &&
                (type === "signin"
                  ? t("signInGithub")
                  : t("signUpGithub"))}
              {buttonStateGitHub === "processing" &&
                (type === "signin"
                  ? t("signingInGithub")
                  : t("signingUpGithub"))}
              {buttonStateGitHub === "done" &&
                (type === "signin"
                  ? t("authSuccess")
                  : t("authSuccess"))}
              {buttonStateGitHub === "error" &&
                (type === "signin"
                  ? t("authError")
                  : t("authError"))}
            </span>
          </Button>
        </CardContent>

        <CardFooter>
          {type === "signin" ? (
            <p>
              {t("noAccount")}{" "}
              <Link href="/signup" className="underline hover:cursor-pointer">
                {t("signUp")}
              </Link>
            </p>
          ) : (
            <p>
              {t("alreadyAccount")}{" "}
              <Link href="/signin" className="underline hover:cursor-pointer">
                {t("signIn")}
              </Link>
            </p>
          )}
        </CardFooter>
      </Card>
    </main>
  );
}
