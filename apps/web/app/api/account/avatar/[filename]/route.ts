import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ filename: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { filename } = await context.params;
  if (!/^avatar-[a-f0-9-]+\.(png|jpg|webp)$/i.test(filename)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const image = await prisma.user.findUnique({ where: { id: session.user.id }, select: { image: true } });
  if (image?.image !== `/api/account/avatar/${filename}`) return NextResponse.json({ error: "Not found" }, { status: 404 });

  try {
    const filePath = path.join(process.env.NOBE_STORAGE_DIR || "/data/nobe-images", session.user.id, filename);
    const bytes = await readFile(filePath);
    const contentType = filename.endsWith(".png") ? "image/png" : filename.endsWith(".webp") ? "image/webp" : "image/jpeg";
    return new NextResponse(bytes, { headers: { "Content-Type": contentType, "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff" } });
  } catch {
    return NextResponse.json({ error: "头像文件不存在" }, { status: 404 });
  }
}
