import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { Geist_Mono, IBM_Plex_Sans, Oxanium } from "next/font/google";
import { Providers } from "@/components/providers";
import { prisma } from "@/lib/prisma";
import { unstable_cache } from "next/cache";
import "@workspace/ui/globals.css";

// Keep database-backed metadata out of the build-time static prerender phase.
export const dynamic = "force-dynamic";

const oxaniumHeading = Oxanium({
  subsets: ["latin"],
  variable: "--font-heading",
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

const getCachedSiteMetadataSettings = unstable_cache(
  async () => prisma.siteSetting.findUnique({ where: { id: "global" } }).catch(() => null),
  ["nobe-site-metadata-v1"],
  { revalidate: 30 },
);

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedSiteMetadataSettings();
  const siteName = settings?.siteName || "Nobe";
  const description = settings?.description || "Remove image backgrounds with AI. Upload, process, and download transparent PNG images in seconds.";
  const keywords = settings?.keywords?.split(",").map((item) => item.trim()).filter(Boolean) || [];
  return { title: siteName, description, keywords };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth" suppressHydrationWarning>
      <body
        className={`${oxaniumHeading.variable} ${ibmPlexSans.variable} ${geistMono.variable} font-sans antialiased `}
      >
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  );
}
