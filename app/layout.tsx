import type { Metadata } from "next";
import "./globals.css";
import { LocaleProvider } from "@/components/locale-provider";

export const metadata: Metadata = {
  title: "Nobe — AI Background Remover",
  description: "Remove image backgrounds cleanly while keeping your original subject.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body><LocaleProvider>{children}</LocaleProvider></body></html>;
}
