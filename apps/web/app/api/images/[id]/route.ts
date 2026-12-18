import { NextRequest, NextResponse } from "next/server";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { IMAGE_RETENTION_MS } from "@/lib/image-retention";
import { getOssObject } from "@/lib/oss";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const image = await prisma.processedImage.findFirst({
    where: { id, userId: session.user.id },
    select: { id: true, userId: true, createdAt: true, sourceStorageKey: true, resultStorageKey: true, layerStorageKeysJson: true },
  });
  if (!image || image.createdAt.getTime() <= Date.now() - IMAGE_RETENTION_MS) return NextResponse.json({ error: "Image has expired or was not found" }, { status: 404 });

  const variant = request.nextUrl.searchParams.get("variant");
  const layerIndex = Number(request.nextUrl.searchParams.get("index"));
  const isLayer = variant === "layer" && Number.isInteger(layerIndex) && layerIndex >= 1 && layerIndex < 20;
  if (variant !== "source" && variant !== "result" && !isLayer) {
    return NextResponse.json({ error: "Invalid image variant" }, { status: 400 });
  }

  try {
    let bytes: Buffer;
    let contentType: string;
    let storageKey: string | null = null;
    if (variant === "source") storageKey = image.sourceStorageKey;
    else if (variant === "result") storageKey = image.resultStorageKey;
    else if (isLayer && image.layerStorageKeysJson) {
      const keys = JSON.parse(image.layerStorageKeysJson) as string[];
      storageKey = keys[layerIndex - 1] || null;
    }

    if (storageKey) {
      const object = await getOssObject(storageKey);
      bytes = object.bytes;
      contentType = object.contentType;
    } else {
      const directory = path.join(process.env.NOBE_STORAGE_DIR || "/data/nobe-images", session.user.id);
      const files = await readdir(directory);
      const filename = variant === "result"
        ? files.find((name) => name.startsWith(id + "-result."))
        : isLayer
          ? files.find((name) => name.startsWith(id + "-layer-" + layerIndex + "."))
          : files.find((name) => name.startsWith(id + "-source."));
      if (!filename) return NextResponse.json({ error: "Image file not found" }, { status: 404 });
      bytes = await readFile(path.join(directory, filename));
      const ext = path.extname(filename).toLowerCase();
      contentType = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : ext === ".heic" ? "image/heic" : "image/jpeg";
    }

    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(bytes.length),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Failed to read stored image:", error);
    return NextResponse.json({ error: "Unable to load image" }, { status: 500 });
  }
}
