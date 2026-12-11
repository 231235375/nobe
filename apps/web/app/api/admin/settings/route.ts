import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
};

export async function GET() {
  if (!await isAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const settings = await prisma.siteSetting.upsert({ where: { id: "global" }, create: defaults, update: {} });
  return NextResponse.json(settings);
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
  if (!siteName || !description || !footerText || siteName.length > 80 || description.length > 320 || keywords.length > 1000 || footerText.length > 500) {
    return NextResponse.json({ error: "Settings are empty or exceed the allowed length" }, { status: 400 });
  }
  const settings = await prisma.siteSetting.upsert({
    where: { id: "global" }, create: { ...defaults, siteName, description, keywords, footerText },
    update: { siteName, description, keywords, footerText },
  });
  return NextResponse.json(settings);
}
