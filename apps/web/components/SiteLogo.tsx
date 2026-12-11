"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

export default function SiteLogo() {
  const [logoUrl, setLogoUrl] = useState("/logo.png");
  useEffect(() => {
    let mounted = true;
    fetch("/api/site-settings", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((settings) => { if (mounted && settings?.logoUrl) setLogoUrl(settings.logoUrl); })
      .catch(() => undefined);
    return () => { mounted = false; };
  }, []);
  return <Image src={logoUrl} alt="Nobe" width={240} height={80} unoptimized className="h-10 w-auto max-w-[180px] object-contain sm:h-12 sm:max-w-[220px]" />;
}
