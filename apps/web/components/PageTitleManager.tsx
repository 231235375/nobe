"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/components/language-provider";

const pageTitles = {
  zh: { home: "首页", workspace: "工作台", account: "账户", settings: "设置", referrals: "邀请好友", signin: "登录", signup: "注册", fallback: "页面" },
  en: { home: "Home", workspace: "Workspace", account: "Account", settings: "Settings", referrals: "Invite Friends", signin: "Sign In", signup: "Sign Up", fallback: "Page" },
  ja: { home: "ホーム", workspace: "ワークスペース", account: "アカウント", settings: "設定", referrals: "友達を招待", signin: "ログイン", signup: "新規登録", fallback: "ページ" },
  ko: { home: "홈", workspace: "작업 공간", account: "계정", settings: "설정", referrals: "친구 초대", signin: "로그인", signup: "회원가입", fallback: "페이지" },
  fr: { home: "Accueil", workspace: "Espace de travail", account: "Compte", settings: "Paramètres", referrals: "Inviter des amis", signin: "Connexion", signup: "Inscription", fallback: "Page" },
  de: { home: "Startseite", workspace: "Arbeitsbereich", account: "Konto", settings: "Einstellungen", referrals: "Freunde einladen", signin: "Anmelden", signup: "Registrieren", fallback: "Seite" },
} as const;

export default function PageTitleManager() {
  const pathname = usePathname();
  const { language } = useLanguage();
  const [siteName, setSiteName] = useState("Nobe");

  useEffect(() => {
    let active = true;
    fetch("/api/site-settings", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((settings) => {
        if (active && typeof settings?.siteName === "string" && settings.siteName.trim()) {
          setSiteName(settings.siteName.trim());
        }
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (pathname === "/admin" || pathname.startsWith("/admin/")) return;
    const titles = pageTitles[language] || pageTitles.zh;
    let page = titles.fallback;
    if (pathname === "/") page = titles.home;
    else if (pathname === "/app" || pathname.startsWith("/app/")) page = titles.workspace;
    else if (pathname === "/account" || pathname.startsWith("/account/")) page = titles.account;
    else if (pathname === "/settings" || pathname.startsWith("/settings/")) page = titles.settings;
    else if (pathname === "/referrals" || pathname.startsWith("/referrals/")) page = titles.referrals;
    else if (pathname.includes("/signin")) page = titles.signin;
    else if (pathname.includes("/signup")) page = titles.signup;
    document.title = `${page} - ${siteName}`;
  }, [pathname, language, siteName]);

  return null;
}
