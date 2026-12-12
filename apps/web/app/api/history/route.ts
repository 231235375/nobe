import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { unlink, readdir } from "node:fs/promises";
import path from "node:path";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { IMAGE_RETENTION_MS, getImageExpiresAt } from "@/lib/image-retention";
import { deleteOssObject } from "@/lib/oss";


async function removeOssImageObjects(image: { id: string; sourceStorageKey: string | null; resultStorageKey: string | null; layerStorageKeysJson: string | null }) {
  let layerKeys: string[] = [];
  if (image.layerStorageKeysJson) {
    const parsed: unknown = JSON.parse(image.layerStorageKeysJson);
    if (!Array.isArray(parsed) || parsed.some((key) => typeof key !== "string")) {
      throw new Error("图片图层存储信息格式无效。");
    }
    layerKeys = parsed;
  }
  const keys = [image.sourceStorageKey, image.resultStorageKey, ...layerKeys]
    .filter((key): key is string => Boolean(key));
  await Promise.all(keys.map((key) => deleteOssObject(key)));
}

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
      layerFiles.sort((a, b) => Number(a.match(/-layer-(\d+)\./)?.[1] || 0) - Number(b.match(/-layer-(\d+)\./)?.[1] || 0));
      const layers = [
        { url: image.resultUrl, label: "图层 1" },
        ...layerFiles.map((name) => ({ url: `/api/images/${image.id}?variant=layer&index=${Number(name.match(/-layer-(\d+)\./)?.[1])}`, label: `图层 ${Number(name.match(/-layer-(\d+)\./)?.[1]) + 1}` })),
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
        select: { id: true, sourceStorageKey: true, resultStorageKey: true, layerStorageKeysJson: true },
      });
      const failedIds: string[] = [];
      const deletedIds: string[] = [];
      for (const image of images) {
        try {
          await removeOssImageObjects(image);
          deletedIds.push(image.id);
        } catch (error) {
          console.error("Failed to delete OSS objects for image:", image.id, error);
          failedIds.push(image.id);
        }
      }
      await removeLocalImageFiles(session.user.id, deletedIds);
      if (deletedIds.length > 0) {
        await prisma.processedImage.deleteMany({
          where: { userId: session.user.id, id: { in: deletedIds } },
        });
      }
      return NextResponse.json({
        success: failedIds.length === 0,
        deletedCount: deletedIds.length,
        failedCount: failedIds.length,
        error: failedIds.length ? "部分图片的云端文件删除失败，相关记录已保留，请稍后重试。" : undefined,
      }, { status: failedIds.length ? 207 : 200 });
    }

    if (!id) return NextResponse.json({ error: "Image ID is required" }, { status: 400 });

    const existing = await prisma.processedImage.findFirst({
      where: { id, userId: session.user.id },
      select: { id: true, sourceStorageKey: true, resultStorageKey: true, layerStorageKeysJson: true },
    });
    if (!existing) return NextResponse.json({ error: "Image not found" }, { status: 404 });

    await removeOssImageObjects(existing);
    await removeLocalImageFiles(session.user.id, [id]);
    await prisma.processedImage.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete image history:", error);
    return NextResponse.json({ error: "图片文件删除失败，历史记录已保留，请稍后重试。" }, { status: 500 });
  }
}
