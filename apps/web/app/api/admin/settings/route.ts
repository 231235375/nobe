import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseLocalizedFields, mergeLocalizedFields } from "@/lib/content-i18n";

async function isAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return false;
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { email: true, role: true } });
  const configuredAdmin = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return user?.role === "admin" || (!!configuredAdmin && user?.email.toLowerCase() === configuredAdmin);
}

const defaults = {
  id: "global", siteName: "Nobe",
  description: "Remove image backgrounds with AI. Upload, process, and download transparent PNG images in seconds.",
  keywords: "AI background remover, background removal, transparent PNG, image editing",
  footerText: "Powered by Nobe",
  termsOfServiceUrl: "",
  privacyPolicyUrl: "",
  termsOfServiceContent: "",
  privacyPolicyContent: "",
};

export async function GET() {
  if (!await isAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const settings = await prisma.siteSetting.upsert({ where: { id: "global" }, create: defaults, update: {} });
  const { translationsJson, minimaxH3ApiKeyEncrypted, ...rest } = settings;
  void minimaxH3ApiKeyEncrypted;
  return NextResponse.json({ ...rest, translations: parseLocalizedFields(translationsJson) });
}

export async function PUT(request: Request) {
  if (!await isAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.siteName !== "string" || typeof body.description !== "string" || typeof body.keywords !== "string" || typeof body.footerText !== "string") {
    return NextResponse.json({ error: "Invalid settings payload" }, { status: 400 });
  }
  const siteName = body.siteName.trim();
  const description = body.description.trim();
  const keywords = body.keywords.trim();
  const footerText = body.footerText.trim();
  const termsOfServiceUrl = typeof body.termsOfServiceUrl === "string" ? body.termsOfServiceUrl.trim() : "";
  const privacyPolicyUrl = typeof body.privacyPolicyUrl === "string" ? body.privacyPolicyUrl.trim() : "";
  const termsOfServiceContent = typeof body.termsOfServiceContent === "string" ? body.termsOfServiceContent : "";
  const privacyPolicyContent = typeof body.privacyPolicyContent === "string" ? body.privacyPolicyContent : "";
  const isValidPolicyUrl = (value: string) => !value || (value.length <= 2048 && (value.startsWith("https://") || value.startsWith("http://") || (value.startsWith("/") && !value.startsWith("//"))));
  if (!siteName || !description || !footerText || siteName.length > 80 || description.length > 320 || keywords.length > 1000 || footerText.length > 500 || !isValidPolicyUrl(termsOfServiceUrl) || !isValidPolicyUrl(privacyPolicyUrl) || termsOfServiceContent.length > 50000 || privacyPolicyContent.length > 50000) {
    return NextResponse.json({ error: "Settings are empty or exceed the allowed length" }, { status: 400 });
  }
  const current = await prisma.siteSetting.findUnique({ where: { id: "global" }, select: { translationsJson: true } });
  const translationsJson = JSON.stringify(mergeLocalizedFields(parseLocalizedFields(current?.translationsJson), body.translations, ["siteName", "description", "keywords", "footerText"]));
  const settings = await prisma.siteSetting.upsert({
    where: { id: "global" }, create: { ...defaults, siteName, description, keywords, footerText, termsOfServiceUrl, privacyPolicyUrl, termsOfServiceContent, privacyPolicyContent, translationsJson },
    update: { siteName, description, keywords, footerText, termsOfServiceUrl, privacyPolicyUrl, termsOfServiceContent, privacyPolicyContent, translationsJson },
  });
  const { translationsJson: storedTranslations, ...updatedSettings } = settings;
  return NextResponse.json({ ...updatedSettings, translations: parseLocalizedFields(storedTranslations) });
}
