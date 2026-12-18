import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const types: Record<string, string> = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" };

export async function GET(_request: Request, context: { params: Promise<{ filename: string }> }) {
  const { filename } = await context.params;
  if (!/^site-logo-[a-f0-9-]+\.(png|jpg|webp)$/i.test(filename)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  try {
    const file = await readFile(path.join(process.env.NOBE_STORAGE_DIR || "/data/nobe-images", "site", filename));
    const extension = filename.split(".").pop()?.toLowerCase() || "png";
    return new NextResponse(file, { headers: { "Content-Type": types[extension] || "application/octet-stream", "Cache-Control": "public, max-age=3600" } });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
