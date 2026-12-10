import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Nobe — AI Background Remover",
  description: "Remove image backgrounds cleanly while keeping your original subject.",
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
