"use client";

import Link from "next/link";
import { IconBrandGithub } from "@tabler/icons-react";
import { useLanguage } from "@/components/language-provider";

export default function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="flex flex-col justify-center items-center gap-2 px-6 py-4 w-full text-sm border-t text-gray-700 dark:text-gray-300">
      <div>{t("footer")}</div>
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
