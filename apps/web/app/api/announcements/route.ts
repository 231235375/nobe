import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeContentLocale, parseLocalizedFields, localizedValue } from "@/lib/content-i18n";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const locale = normalizeContentLocale(searchParams.get("lang"));
  const now = new Date();
  const item = await prisma.announcement.findFirst({
    where: { active: true, AND: [{ OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gt: now } }] }] },
    orderBy: [{ updatedAt: "desc" }],
    select: { id: true, title: true, content: true, style: true, buttonText: true, translationsJson: true },
  });
  if (!item) return NextResponse.json({ item: null }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  const translations = parseLocalizedFields(item.translationsJson);
  return NextResponse.json({ item: {
    id: item.id,
    title: localizedValue(item.title, translations, "title", locale),
    content: localizedValue(item.content, translations, "content", locale),
    style: item.style,
    buttonText: localizedValue(item.buttonText, translations, "buttonText", locale),
  } }, { headers: { "Cache-Control": "no-store, max-age=0" } });
}
