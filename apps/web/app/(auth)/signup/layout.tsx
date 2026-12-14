import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Nobe",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
