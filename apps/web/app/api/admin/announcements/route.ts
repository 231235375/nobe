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

function valid(body: any) {
  return body && typeof body.title === "string" && body.title.trim().length > 0 && body.title.trim().length <= 120 &&
    typeof body.content === "string" && body.content.trim().length > 0 && body.content.length <= 5000 &&
    (body.style === "banner" || body.style === "modal") &&
    typeof body.buttonText === "string" && body.buttonText.trim().length > 0 && body.buttonText.length <= 30 &&
    typeof body.active === "boolean" &&
    (body.startsAt == null || (typeof body.startsAt === "string" && !Number.isNaN(Date.parse(body.startsAt)))) &&
    (body.endsAt == null || (typeof body.endsAt === "string" && !Number.isNaN(Date.parse(body.endsAt))));
}
function dates(body: any) {
  const startsAt = body.startsAt ? new Date(body.startsAt) : null;
  const endsAt = body.endsAt ? new Date(body.endsAt) : null;
  return { startsAt, endsAt };
}
export async function GET() {
  if (!await requireAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const items = await prisma.announcement.findMany({ orderBy: [{ createdAt: "desc" }] });
  return NextResponse.json({ items: items.map(({ translationsJson, ...item }) => ({ ...item, translations: parseLocalizedFields(translationsJson) })) });
}
export async function POST(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!valid(body)) return NextResponse.json({ error: "请填写有效的公告标题、内容和展示设置。" }, { status: 400 });
  const { startsAt, endsAt } = dates(body);
  if (startsAt && endsAt && endsAt <= startsAt) return NextResponse.json({ error: "结束时间必须晚于开始时间。" }, { status: 400 });
  const item = await prisma.announcement.create({ data: { title: body.title.trim(), content: body.content.trim(), style: body.style, buttonText: body.buttonText.trim(), active: body.active, startsAt, endsAt, translationsJson: JSON.stringify(sanitizeLocalizedFields(body.translations)) } });
  return NextResponse.json({ item }, { status: 201 });
}
export async function PATCH(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.id !== "string" || !valid(body)) return NextResponse.json({ error: "公告数据无效。" }, { status: 400 });
  const existing = await prisma.announcement.findUnique({ where: { id: body.id } });
  if (!existing) return NextResponse.json({ error: "公告不存在。" }, { status: 404 });
  const { startsAt, endsAt } = dates(body);
  if (startsAt && endsAt && endsAt <= startsAt) return NextResponse.json({ error: "结束时间必须晚于开始时间。" }, { status: 400 });
  const item = await prisma.announcement.update({ where: { id: body.id }, data: { title: body.title.trim(), content: body.content.trim(), style: body.style, buttonText: body.buttonText.trim(), active: body.active, startsAt, endsAt, translationsJson: JSON.stringify(sanitizeLocalizedFields(body.translations)) } });
  return NextResponse.json({ item });
}
export async function DELETE(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.id !== "string") return NextResponse.json({ error: "缺少公告 ID。" }, { status: 400 });
  await prisma.announcement.delete({ where: { id: body.id } });
  return NextResponse.json({ success: true });
}
