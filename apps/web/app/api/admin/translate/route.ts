import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { supportedContentLocales, sanitizeLocalizedFields, type LocalizedFields } from "@/lib/content-i18n";

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return false;
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { email: true, role: true } });
  const configured = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return user?.role === "admin" || (!!configured && user?.email.toLowerCase() === configured);
}

async function translateText(text: string, target: string) {
  const chunks = text.match(/[\s\S]{1,700}/g) || [text];
  const translatedChunks: string[] = [];
  for (const chunk of chunks) {
    const params = new URLSearchParams({ client: "gtx", sl: "auto", tl: target, dt: "t", q: chunk });
    const response = await fetch(`https://translate.googleapis.com/translate_a/single?${params.toString()}`, {
      headers: { "User-Agent": "Mozilla/5.0 Nobe/1.0" },
      signal: AbortSignal.timeout(20000),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Translation provider returned ${response.status}`);
    const data = await response.json();
    const translated = Array.isArray(data?.[0]) ? data[0].map((part: unknown[]) => typeof part?.[0] === "string" ? part[0] : "").join("") : "";
    if (!translated.trim()) throw new Error("Translation provider returned empty text");
    translatedChunks.push(translated);
  }
  return translatedChunks.join("");
}

export async function POST(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || !body.source || typeof body.source !== "object" || Array.isArray(body.source)) {
    return NextResponse.json({ error: "Invalid translation payload" }, { status: 400 });
  }
  const source = body.source as Record<string, unknown>;
  const existing: LocalizedFields = sanitizeLocalizedFields(body.translations);
  const fields = Object.entries(source).filter(([key, value]) => /^[a-zA-Z][a-zA-Z0-9_]{0,79}$/.test(key) && typeof value === "string" && value.trim().length > 0 && value.length <= 5000);
  if (!fields.length || fields.length > 20) return NextResponse.json({ error: "No translatable content" }, { status: 400 });

  const targets = supportedContentLocales.filter(locale => locale !== "zh");
  const output: LocalizedFields = structuredClone(existing);
  const failures: string[] = [];
  const sourceHash = (text: string) => createHash("sha256").update(text).digest("hex");
  const jobs = fields.flatMap(([field, raw]) => targets.flatMap(locale => {
    const text = (raw as string).trim();
    const current = existing[field]?.[locale]?.trim();
    let metadata: Record<string, string> = {};
    try { metadata = JSON.parse(existing.__auto?.[locale] || "{}"); } catch { metadata = {}; }
    if (current && (!metadata[field] || metadata[field] === sourceHash(text))) return [];
    return [{ field, text, locale }];
  }));
  let cursor = 0;
  const workers = Array.from({ length: Math.min(4, jobs.length) }, async () => {
    while (cursor < jobs.length) {
      const job = jobs[cursor++];
      if (!job) return;
      try {
        const translated = await translateText(job.text, job.locale);
        output[job.field] = { ...(output[job.field] || {}), [job.locale]: translated };
        let metadata: Record<string, string> = {};
        try { metadata = JSON.parse(output.__auto?.[job.locale] || "{}"); } catch { metadata = {}; }
        metadata[job.field] = sourceHash(job.text);
        output.__auto = { ...(output.__auto || {}), [job.locale]: JSON.stringify(metadata) };
      } catch {
        failures.push(`${job.field}:${job.locale}`);
      }
    }
  });
  await Promise.all(workers);
  return NextResponse.json({ translations: output, generated: jobs.length - failures.length, failed: failures }, {
    headers: { "Cache-Control": "no-store" },
  });
}
