"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

export default function SiteLogo() {
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  useEffect(() => {
    let mounted = true;
    fetch("/api/site-settings", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((settings) => { if (mounted && settings?.logoUrl) setLogoUrl(settings.logoUrl); })
      .catch(() => undefined);
    return () => { mounted = false; };
  }, []);
  return (
    <>
      <Image src={logoUrl || "/nobe-logo-light.svg"} alt="nobe." width={240} height={94} unoptimized className={`h-8 w-auto max-w-[150px] object-contain sm:h-9 sm:max-w-[170px] md:h-10 md:max-w-[185px] ${logoUrl ? "" : "dark:hidden"}`} />
      {!logoUrl && <Image src="/nobe-logo-dark.svg" alt="nobe." width={240} height={94} unoptimized className="hidden h-8 w-auto max-w-[150px] object-contain sm:h-9 sm:max-w-[170px] md:h-10 md:max-w-[185px] dark:block" />}
    </>
  );
}
