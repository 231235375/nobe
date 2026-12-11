import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const maxDuration = 180;

const MAX_FILE_SIZE = 50 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic"]);

function extensionFor(file: File) {
  const ext = path.extname(file.name).toLowerCase();
  if ([".jpg", ".jpeg", ".png", ".webp", ".heic"].includes(ext)) return ext;
  return file.type === "image/png" ? ".png" : file.type === "image/webp" ? ".webp" : file.type === "image/heic" ? ".heic" : ".jpg";
}

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const apiKey = process.env.PHOTOROOM_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Image processing is not configured yet." }, { status: 503 });

  let sourcePath: string | undefined;
  let resultPath: string | undefined;

  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please select an image file." }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json({ error: "Supported formats: PNG, JPG, WEBP and HEIC." }, { status: 415 });
    }
    if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "Image size must be between 1 byte and 50 MB." }, { status: 413 });
    }

    const body = new FormData();
    body.append("image_file", file, file.name);
    body.append("format", "png");

    const response = await fetch("https://sdk.photoroom.com/v1/segment", {
      method: "POST",
      headers: { "x-api-key": apiKey },
      body,
      signal: AbortSignal.timeout(150000),
      cache: "no-store",
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error("Photoroom API failed:", response.status, detail.slice(0, 500));
      const status = response.status === 429 ? 429 : response.status === 401 || response.status === 403 ? 502 : 502;
      return NextResponse.json(
        { error: response.status === 429 ? "Image service is busy. Please try again shortly." : "Image processing failed. Please try again." },
        { status }
      );
    }

    const result = Buffer.from(await response.arrayBuffer());
    if (!result.length || response.headers.get("content-type")?.includes("application/json")) {
      return NextResponse.json({ error: "The image service returned an invalid result." }, { status: 502 });
    }

    const id = randomUUID();
    const userDir = path.join(process.env.NOBE_STORAGE_DIR || "/data/nobe-images", session.user.id);
    await mkdir(userDir, { recursive: true });
    sourcePath = path.join(userDir, id + "-source" + extensionFor(file));
    resultPath = path.join(userDir, id + "-result.png");

    await writeFile(sourcePath, Buffer.from(await file.arrayBuffer()), { flag: "wx" });
    await writeFile(resultPath, result, { flag: "wx" });

    const image = await prisma.processedImage.create({
      data: {
        id,
        userId: session.user.id,
        originalName: file.name.slice(0, 255),
        sourceUrl: `/api/images/${id}?variant=source`,
        resultUrl: `/api/images/${id}?variant=result`,
      },
    });

    return NextResponse.json({
      image: {
        id: image.id,
        originalName: image.originalName,
        sourceUrl: image.sourceUrl,
        resultUrl: image.resultUrl,
        createdAt: image.createdAt,
      },
    });
  } catch (error) {
    if (sourcePath) await unlink(sourcePath).catch(() => undefined);
    if (resultPath) await unlink(resultPath).catch(() => undefined);
    console.error("Image processing request failed:", error);
    const message = error instanceof Error && error.name === "TimeoutError"
      ? "Image processing timed out. Please try again."
      : "Unable to process this image right now.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
