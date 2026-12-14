import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sanitizeLocalizedFields, parseLocalizedFields } from "@/lib/content-i18n";

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return false;
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { email: true, role: true } });
  const configured = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return user?.role === "admin" || (!!configured && user?.email.toLowerCase() === configured);
}

function validPayload(body: any) {
  return body && typeof body.label === "string" && body.label.trim().length > 0 &&
    body.label.trim().length <= 60 && typeof body.url === "string" &&
    body.url.trim().length > 0 && body.url.trim().length <= 500 &&
    (body.url.startsWith("/") || body.url.startsWith("https://") || body.url.startsWith("http://") || body.url.startsWith("#"));
}

async function validateParent(parentId: string | null | undefined) {
  if (!parentId) return true;
  const parent = await prisma.navigationItem.findUnique({ where: { id: parentId }, select: { parentId: true } });
  return !!parent && parent.parentId === null;
}

export async function GET() {
  if (!await requireAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const items = await prisma.navigationItem.findMany({ orderBy: [{ parentId: "asc" }, { sortOrder: "asc" }, { createdAt: "asc" }] });
  return NextResponse.json({ items: items.map(({ translationsJson, ...item }) => ({ ...item, translations: parseLocalizedFields(translationsJson) })) });
}

export async function POST(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!validPayload(body)) return NextResponse.json({ error: "请填写有效的导航名称和链接" }, { status: 400 });
  const parentId = typeof body.parentId === "string" && body.parentId ? body.parentId : null;
  if (!await validateParent(parentId)) return NextResponse.json({ error: "二级导航只能挂在一级导航下" }, { status: 400 });
  const item = await prisma.navigationItem.create({ data: {
    label: body.label.trim(), translationsJson: JSON.stringify(sanitizeLocalizedFields(body.translations)), url: body.url.trim(), parentId,
    sortOrder: Number.isFinite(Number(body.sortOrder)) ? Math.trunc(Number(body.sortOrder)) : 0,
    showOnHome: body.showOnHome !== false, showInApp: body.showInApp === true, active: body.active !== false,
  } });
  return NextResponse.json({ item }, { status: 201 });
}

export async function PATCH(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.id !== "string" || !validPayload(body)) return NextResponse.json({ error: "无效的导航数据" }, { status: 400 });
  const existing = await prisma.navigationItem.findUnique({ where: { id: body.id } });
  if (!existing) return NextResponse.json({ error: "导航不存在" }, { status: 404 });
  const parentId = typeof body.parentId === "string" && body.parentId ? body.parentId : null;
  if (parentId === body.id || !await validateParent(parentId)) return NextResponse.json({ error: "二级导航只能挂在其他一级导航下" }, { status: 400 });
  if (existing.parentId === null && await prisma.navigationItem.count({ where: { parentId: body.id } }) > 0 && parentId) {
    return NextResponse.json({ error: "请先移动该一级导航下的二级导航" }, { status: 400 });
  }
  const item = await prisma.navigationItem.update({ where: { id: body.id }, data: {
    label: body.label.trim(), translationsJson: JSON.stringify(sanitizeLocalizedFields(body.translations)), url: body.url.trim(), parentId,
    sortOrder: Number.isFinite(Number(body.sortOrder)) ? Math.trunc(Number(body.sortOrder)) : 0,
    showOnHome: body.showOnHome === true, showInApp: body.showInApp === true, active: body.active === true,
  } });
  return NextResponse.json({ item });
}

export async function DELETE(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.id !== "string") return NextResponse.json({ error: "缺少导航 ID" }, { status: 400 });
  await prisma.navigationItem.delete({ where: { id: body.id } });
  return NextResponse.json({ success: true });
}
