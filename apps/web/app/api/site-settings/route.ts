import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeContentLocale, parseLocalizedFields, localizedValue } from "@/lib/content-i18n";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const locale = normalizeContentLocale(searchParams.get("lang"));
  const settings = await prisma.siteSetting.findUnique({ where: { id: "global" }, select: { siteName: true, description: true, keywords: true, footerText: true, logoUrl: true, termsOfServiceUrl: true, privacyPolicyUrl: true, termsOfServiceContent: true, privacyPolicyContent: true, briaDisplayName: true, briaDescription: true, nanoDisplayName: true, nanoDescription: true, workspaceUploadHint: true, workspaceIntroText: true, translationsJson: true } }).catch(() => null);
  const translations = parseLocalizedFields(settings?.translationsJson);
  return NextResponse.json({
    siteName: localizedValue(settings?.siteName || "Nobe", translations, "siteName", locale),
    description: localizedValue(settings?.description || "", translations, "description", locale),
    keywords: localizedValue(settings?.keywords || "", translations, "keywords", locale),
    footerText: localizedValue(settings?.footerText || "Powered by Nobe", translations, "footerText", locale),
    briaDisplayName: localizedValue(settings?.briaDisplayName || "Bria RMBG 3.0", translations, "briaDisplayName", locale),
    briaDescription: localizedValue(settings?.briaDescription || "", translations, "briaDescription", locale),
    nanoDisplayName: localizedValue(settings?.nanoDisplayName || "Nano Banana 3", translations, "nanoDisplayName", locale),
    nanoDescription: localizedValue(settings?.nanoDescription || "", translations, "nanoDescription", locale),
    workspaceUploadHint: localizedValue(settings?.workspaceUploadHint || "", translations, "workspaceUploadHint", locale),
    workspaceIntroText: localizedValue(settings?.workspaceIntroText || "", translations, "workspaceIntroText", locale),
    logoUrl: settings?.logoUrl || null,
    termsOfServiceUrl: settings?.termsOfServiceUrl || "",
    privacyPolicyUrl: settings?.privacyPolicyUrl || "",
    termsOfServiceContent: settings?.termsOfServiceContent || "",
    privacyPolicyContent: settings?.privacyPolicyContent || "",
  }, { headers: { "Cache-Control": "no-store" } });
}
