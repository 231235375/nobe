import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { unlink, readdir } from "node:fs/promises";
import path from "node:path";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { IMAGE_RETENTION_MS, getImageExpiresAt } from "@/lib/image-retention";

async function removeLocalImageFiles(userId: string, ids: string[]) {
  const directory = path.join(process.env.NOBE_STORAGE_DIR || "/data/nobe-images", userId);
  for (const id of ids) {
    try {
      const names = await readdir(directory);
      const matches = names.filter((name) => name.startsWith(`${id}-`));
      await Promise.all(matches.map((name) => unlink(path.join(directory, name)).catch(() => undefined)));
    } catch {
      // Missing files are already deleted; history cleanup should still complete.
    }
  }
}

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const cutoff = new Date(Date.now() - IMAGE_RETENTION_MS);
    const images = await prisma.processedImage.findMany({
      where: { userId: session.user.id, createdAt: { gt: cutoff } },
      orderBy: { createdAt: "desc" },
    });
    const directory = path.join(process.env.NOBE_STORAGE_DIR || "/data/nobe-images", session.user.id);
    const imagesWithLayers = await Promise.all(images.map(async (image) => {
      let layerFiles: string[] = [];
      try {
        layerFiles = (await readdir(directory)).filter((name) => new RegExp(`^${image.id}-layer-\\d+\\.`).test(name));
      } catch {
        // A missing local directory is handled as an empty layer list.
      }
      layerFiles.sort((a, b) => Number(a.match(/-layer-(\\d+)\\./)?.[1] || 0) - Number(b.match(/-layer-(\\d+)\\./)?.[1] || 0));
      const layers = [
        { url: image.resultUrl, label: "图层 1" },
        ...layerFiles.map((name) => ({ url: `/api/images/${image.id}?variant=layer&index=${Number(name.match(/-layer-(\\d+)\\./)?.[1])}`, label: `图层 ${Number(name.match(/-layer-(\\d+)\\./)?.[1]) + 1}` })),
      ];
      return { ...image, layers: layers.length > 1 ? layers : [], expiresAt: getImageExpiresAt(image.createdAt).toISOString() };
    }));
    return NextResponse.json({ images: imagesWithLayers });
  } catch (error) {
    console.error("Failed to fetch image history:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = request.nextUrl.searchParams.get("id");
  const all = request.nextUrl.searchParams.get("all");

  try {
    if (all === "true") {
      const images = await prisma.processedImage.findMany({
        where: { userId: session.user.id },
        select: { id: true },
      });
      await removeLocalImageFiles(session.user.id, images.map((image) => image.id));
      await prisma.processedImage.deleteMany({ where: { userId: session.user.id } });
      return NextResponse.json({ success: true });
    }

    if (!id) return NextResponse.json({ error: "Image ID is required" }, { status: 400 });

    const existing = await prisma.processedImage.findFirst({
      where: { id, userId: session.user.id },
      select: { id: true },
    });
    if (!existing) return NextResponse.json({ error: "Image not found" }, { status: 404 });

    await removeLocalImageFiles(session.user.id, [id]);
    await prisma.processedImage.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete image history:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
