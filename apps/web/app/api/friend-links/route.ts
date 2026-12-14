import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeContentLocale, parseLocalizedFields, localizedValue } from "@/lib/content-i18n";

export async function GET(request: Request) {\n  const { searchParams } = new URL(request.url);\n  const locale = normalizeContentLocale(searchParams.get("lang"));
  const items = await prisma.friendLink.findMany({
    where: { active: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, translationsJson: true, url: true },
  });
  return NextResponse.json({ items: items.map(({ translationsJson, ...item }) => ({ ...item, name: localizedValue(item.name, parseLocalizedFields(translationsJson), "name", locale) })) }, { headers: { "Cache-Control": "no-store" } });
}
