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

const SITE_URL = "https://www.nobe.cc";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedSiteMetadataSettings();
  const siteName = settings?.siteName?.trim() || "Nobe";
  const description = settings?.description?.trim() || "Nobe 是一站式 AI 图像创作平台，提供在线 AI 智能抠图、图片背景移除、图像处理和图生视频工具。";
  const keywords = settings?.keywords?.split(",").map((item) => item.trim()).filter(Boolean) || [];

  return {
    metadataBase: new URL(SITE_URL),
    applicationName: siteName,
    title: siteName,
    description,
    keywords: [...new Set(["Nobe", "AI 智能抠图", "在线抠图", "图片去背景", "AI 图像处理", "图生视频", ...keywords])],
    alternates: { canonical: "/" },
    robots: { index: true, follow: true, "max-image-preview": "large" },
    openGraph: {
      type: "website",
      url: SITE_URL,
      siteName,
      title: siteName,
      description,
      locale: "zh_CN",
    },
    twitter: {
      card: "summary_large_image",
      title: siteName,
      description,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getCachedSiteMetadataSettings();
  const siteName = settings?.siteName?.trim() || "Nobe";
  const description = settings?.description?.trim() || "Nobe 是一站式 AI 图像创作平台，提供在线 AI 智能抠图、图片背景移除、图像处理和图生视频工具。";
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: siteName,
      url: SITE_URL,
      logo: `${SITE_URL}/nobe-logo-light.svg`,
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: siteName,
      url: SITE_URL,
      inLanguage: ["zh-CN", "en", "ja", "ko", "fr", "de"],
      description,
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: siteName,
      url: SITE_URL,
      applicationCategory: "MultimediaApplication",
      applicationSubCategory: "AI image editing and background removal",
      operatingSystem: "Web",
      description,
      featureList: [
        "AI image background removal",
        "Transparent PNG export",
        "AI image editing and layer separation",
        "Image-to-video generation",
      ],
    },
  ];

  return (
    <html lang="zh-CN" className="scroll-smooth" suppressHydrationWarning>
      <body
        className={`${oxaniumHeading.variable} ${ibmPlexSans.variable} ${geistMono.variable} font-sans antialiased `}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  );
}
