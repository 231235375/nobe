import { NextRequest, NextResponse } from "next/server";
import { readdir, readFile, stat, unlink } from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";

const TOKEN_PATTERN = /^[a-f0-9-]{36}$/;
const MAX_AGE_MS = 2 * 60 * 60 * 1000;

function contentTypeFor(filename: string) {
  const ext = path.extname(filename).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  return "application/octet-stream";
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!TOKEN_PATTERN.test(token)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const directory = path.join(process.env.NOBE_STORAGE_DIR || "/data/nobe-images", ".provider-assets");
  try {
    const names = await readdir(directory);
    const filename = names.find((name) => name.startsWith(token + "."));
    if (!filename) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const filePath = path.join(directory, filename);
    const info = await stat(filePath);
    if (!info.isFile() || Date.now() - info.mtimeMs > MAX_AGE_MS) {
      await unlink(filePath).catch(() => undefined);
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const bytes = await readFile(filePath);
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": contentTypeFor(filename),
        "Content-Length": String(bytes.length),
        "Cache-Control": "public, max-age=300, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
