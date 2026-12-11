"use client";

import Link from "next/link";
import { IconBrandGithub } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { useLanguage } from "@/components/language-provider";

export default function Footer() {
  const { t } = useLanguage();
  const [footerText, setFooterText] = useState(t("footer"));
  useEffect(() => {
    fetch("/api/site-settings", { cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((data) => { if (data?.footerText) setFooterText(data.footerText); }).catch(() => undefined);
  }, []);
  return (
    <footer className="flex flex-col justify-center items-center gap-2 px-6 py-4 w-full text-sm border-t text-gray-700 dark:text-gray-300">
      <div>{footerText}</div>
      <Link
        href="https://github.com/231235375/nobe"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-1 underline"
      >
        <IconBrandGithub className="size-3.5" />
        <span>231235375/nobe</span>
      </Link>
    </footer>
  );
}
