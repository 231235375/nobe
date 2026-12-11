import { randomUUID } from "node:crypto";
import { mkdir, readdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
const MAX_SIZE = 5 * 1024 * 1024;

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return false;
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { email: true, role: true } });
  const configured = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return user?.role === "admin" || (!!configured && user?.email.toLowerCase() === configured);
}

export async function POST(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "请选择 Logo 图片" }, { status: 400 });
  if (file.size <= 0 || file.size > MAX_SIZE) return NextResponse.json({ error: "Logo 文件不能超过 5MB" }, { status: 413 });

  const bytes = Buffer.from(await file.arrayBuffer());
  const isPng = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isWebp = bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  if (!isPng && !isJpeg && !isWebp) return NextResponse.json({ error: "仅支持 PNG、JPG 或 WEBP 格式" }, { status: 415 });

  const extension = isPng ? "png" : isJpeg ? "jpg" : "webp";
  const filename = `site-logo-${randomUUID()}.${extension}`;
  const directory = path.join(process.env.NOBE_STORAGE_DIR || "/data/nobe-images", "site");
  await mkdir(directory, { recursive: true });
  const filePath = path.join(directory, filename);
  await writeFile(filePath, bytes, { flag: "wx" });
  try {
    const logoUrl = `/api/site-logo/${filename}`;
    await prisma.siteSetting.upsert({
      where: { id: "global" },
      create: { id: "global", logoUrl },
      update: { logoUrl },
    });
    const existing = await readdir(directory);
    await Promise.all(existing.filter((name) => name.startsWith("site-logo-") && name !== filename).map((name) => unlink(path.join(directory, name)).catch(() => undefined)));
    return NextResponse.json({ logoUrl });
  } catch (error) {
    await unlink(filePath).catch(() => undefined);
    console.error("Website logo upload failed:", error);
    return NextResponse.json({ error: "Logo 保存失败，请稍后重试" }, { status: 500 });
  }
}


export async function DELETE() {
  if (!await requireAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  await prisma.siteSetting.upsert({ where: { id: "global" }, create: { id: "global", logoUrl: null }, update: { logoUrl: null } });
  return NextResponse.json({ success: true, logoUrl: null });
}
