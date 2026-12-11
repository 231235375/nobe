"use client";

import * as React from "react";
import { LanguageProvider } from "@/components/language-provider";
import AnnouncementDisplay from "@/components/AnnouncementDisplay";
import { ThemeProvider as NextThemesProvider } from "next-themes";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      enableColorScheme
    >
      <LanguageProvider><AnnouncementDisplay />{children}</LanguageProvider>
    </NextThemesProvider>
  );
}
