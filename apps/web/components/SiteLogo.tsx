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
      <Image src={logoUrl || "/nobe-logo-light.svg"} alt="Nobe" width={300} height={100} unoptimized className={`h-10 w-auto max-w-[180px] object-contain sm:h-12 sm:max-w-[220px] ${logoUrl ? "" : "dark:hidden"}`} />
      {!logoUrl && <Image src="/nobe-logo-dark.svg" alt="Nobe" width={300} height={100} unoptimized className="hidden h-10 w-auto max-w-[180px] object-contain sm:h-12 sm:max-w-[220px] dark:block" />}
    </>
  );
}
