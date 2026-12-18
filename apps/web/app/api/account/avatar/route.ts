import { randomUUID } from "node:crypto";
import { mkdir, readdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const MAX_AVATAR_SIZE = 3 * 1024 * 1024;

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "请选择头像图片" }, { status: 400 });
  if (file.size <= 0 || file.size > MAX_AVATAR_SIZE) return NextResponse.json({ error: "头像大小不能超过 3MB" }, { status: 413 });

  const bytes = Buffer.from(await file.arrayBuffer());
  const isPng = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isWebp = bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  if (!isPng && !isJpeg && !isWebp) return NextResponse.json({ error: "仅支持有效的 PNG、JPG 或 WEBP 图片" }, { status: 415 });

  const extension = isPng ? "png" : isJpeg ? "jpg" : "webp";
  const filename = `avatar-${randomUUID()}.${extension}`;
  const directory = path.join(process.env.NOBE_STORAGE_DIR || "/data/nobe-images", session.user.id);
  await mkdir(directory, { recursive: true });
  const filePath = path.join(directory, filename);
  await writeFile(filePath, bytes, { flag: "wx" });

  try {
    const image = `/api/account/avatar/${filename}`;
    const user = await prisma.user.update({
      where: { id: session.user.id },
      data: { image },
      select: { id: true, uid: true, name: true, email: true, image: true, createdAt: true, role: true },
    });
    const existing = await readdir(directory);
    await Promise.all(existing.filter((name) => name.startsWith("avatar-") && name !== filename).map((name) => unlink(path.join(directory, name)).catch(() => undefined)));
    return NextResponse.json({ profile: user });
  } catch (error) {
    await unlink(filePath).catch(() => undefined);
    console.error("Avatar upload failed:", error);
    return NextResponse.json({ error: "头像保存失败，请稍后重试" }, { status: 500 });
  }
}
