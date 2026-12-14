import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeContentLocale, parseLocalizedFields, localizedValue } from "@/lib/content-i18n";

export async function GET(request: Request) {\n  const { searchParams } = new URL(request.url);\n  const locale = normalizeContentLocale(searchParams.get("lang"));
  const settings = await prisma.siteSetting.findUnique({ where: { id: "global" }, select: { paymentPackagesJson: true } });
  let packages: any[] = [];
  try {
    const parsed = JSON.parse(settings?.paymentPackagesJson || "[]");
    if (Array.isArray(parsed)) packages = parsed.filter((item) => item && item.active === true);
  } catch { packages = []; }
  packages.sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0));
  return NextResponse.json({ packages: packages.map(({ id, name, priceCents, points, bonusPoints, description, translations }) => { const fields = translations && typeof translations === "object" ? translations : {}; const localized = (key: string, fallback: string) => typeof fields[key]?.[locale] === "string" && fields[key][locale].trim() ? fields[key][locale] : fallback; return { id, name: localized("name", name), priceCents, points, bonusPoints, description: localized("description", description || "") }; }) });
}
