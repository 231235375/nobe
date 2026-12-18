"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

export default function SiteLogo() {
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    fetch("/api/site-settings", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((settings) => {
        if (mounted && typeof settings?.logoUrl === "string" && settings.logoUrl) {
          setLogoUrl(settings.logoUrl);
        }
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  const imageClassName = "object-contain";

  return (
    <span className="relative inline-block h-8 w-[150px] shrink-0 sm:h-9 sm:w-[170px] md:h-10 md:w-[185px]">
      <Image
        src={logoUrl || "/nobe-logo-light.svg"}
        alt="nobe."
        fill
        priority
        unoptimized
        sizes="(min-width: 768px) 185px, (min-width: 640px) 170px, 150px"
        className={`${imageClassName} ${logoUrl ? "" : "dark:hidden"}`}
      />
      {!logoUrl && (
        <Image
          src="/nobe-logo-dark.svg"
          alt="nobe."
          fill
          priority
          unoptimized
          sizes="(min-width: 768px) 185px, (min-width: 640px) 170px, 150px"
          className={`hidden ${imageClassName} dark:block`}
        />
      )}
    </span>
  );
}
