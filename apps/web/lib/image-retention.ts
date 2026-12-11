import { unlink, readdir } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";

export const IMAGE_RETENTION_DAYS = 7;
export const IMAGE_RETENTION_MS = IMAGE_RETENTION_DAYS * 24 * 60 * 60 * 1000;

export function getImageExpiresAt(createdAt: Date | string) {
  return new Date(new Date(createdAt).getTime() + IMAGE_RETENTION_MS);
}

export async function cleanupExpiredImages() {
  const cutoff = new Date(Date.now() - IMAGE_RETENTION_MS);
  const expired = await prisma.processedImage.findMany({
    where: { createdAt: { lte: cutoff } },
    select: { id: true, userId: true },
  });

  if (expired.length === 0) return 0;

  const storageRoot = process.env.NOBE_STORAGE_DIR || "/data/nobe-images";
  const byUser = new Map<string, string[]>();
  for (const image of expired) {
    const ids = byUser.get(image.userId) || [];
    ids.push(image.id);
    byUser.set(image.userId, ids);
  }

  const failedIds: string[] = [];
  for (const [userId, ids] of byUser) {
    const directory = path.join(storageRoot, userId);
    let names: string[];
    try {
      names = await readdir(directory);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") continue;
      console.error("Failed to list expired image files:", userId, error);
      failedIds.push(...ids);
      continue;
    }

    for (const id of ids) {
      const files = names.filter((name) =>
        name === `${id}-result.png` || name.startsWith(`${id}-source.`)
      );
      try {
        await Promise.all(files.map((name) => unlink(path.join(directory, name)).catch((error: NodeJS.ErrnoException) => {
          if (error.code !== "ENOENT") throw error;
        })));
      } catch (error) {
        console.error("Failed to remove expired image:", id, error);
        failedIds.push(id);
      }
    }
  }

  const deleted = await prisma.processedImage.deleteMany({
    where: { createdAt: { lte: cutoff }, id: { notIn: failedIds } },
  });
  console.info(`Nobe image retention cleanup removed ${deleted.count} expired records.`);
  return deleted.count;
}
