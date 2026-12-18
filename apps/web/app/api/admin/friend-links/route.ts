import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeLocalizedFields, parseLocalizedFields } from "@/lib/content-i18n";

async function isAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return false;
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { email: true, role: true } });
  const configuredAdmin = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return user?.role === "admin" || (!!configuredAdmin && user?.email.toLowerCase() === configuredAdmin);
}

function validUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 500) return false;
  try { const url = new URL(value); return url.protocol === "https:" || url.protocol === "http:"; } catch { return false; }
}

export async function GET() {
  if (!await isAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const items = await prisma.friendLink.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] });
  return NextResponse.json({ items: items.map(({ translationsJson, ...item }) => ({ ...item, translations: parseLocalizedFields(translationsJson) })) });
}

export async function POST(request: Request) {
  if (!await isAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 80 || !validUrl(body.url) || !Number.isInteger(Number(body.sortOrder ?? 0))) {
    return NextResponse.json({ error: "请填写有效的名称、HTTP/HTTPS 链接和排序数字。" }, { status: 400 });
  }
  const item = await prisma.friendLink.create({ data: { name: body.name.trim(), translationsJson: JSON.stringify(sanitizeLocalizedFields(body.translations)), url: body.url.trim(), sortOrder: Number(body.sortOrder ?? 0), active: body.active !== false } });
  return NextResponse.json({ item }, { status: 201 });
}

export async function PATCH(request: Request) {
  if (!await isAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.id !== "string" || !body.id || typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 80 || !validUrl(body.url) || !Number.isInteger(Number(body.sortOrder ?? 0)) || typeof body.active !== "boolean") {
    return NextResponse.json({ error: "请填写有效的友情链接信息。" }, { status: 400 });
  }
  const item = await prisma.friendLink.update({ where: { id: body.id }, data: { name: body.name.trim(), translationsJson: JSON.stringify(sanitizeLocalizedFields(body.translations)), url: body.url.trim(), sortOrder: Number(body.sortOrder ?? 0), active: body.active } });
  return NextResponse.json({ item });
}

export async function DELETE(request: Request) {
  if (!await isAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.id !== "string" || !body.id) return NextResponse.json({ error: "缺少友情链接 ID。" }, { status: 400 });
  await prisma.friendLink.delete({ where: { id: body.id } });
  return NextResponse.json({ success: true });
}
