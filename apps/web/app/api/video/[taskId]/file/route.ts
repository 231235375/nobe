import { NextRequest, NextResponse } from "next/server";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(request: NextRequest, context: { params: Promise<{ taskId: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "请先登录。" }, { status: 401 });
  const { taskId } = await context.params;
  const task = await prisma.videoGenerationTask.findFirst({
    where: { id: taskId, userId: session.user.id, status: "succeeded" },
    select: { fileName: true },
  });
  if (!task?.fileName || task.fileName !== taskId + ".mp4") return NextResponse.json({ error: "视频文件不存在。" }, { status: 404 });

  const filePath = path.join(process.env.NOBE_STORAGE_DIR || "/data/nobe-images", ".videos", session.user.id, task.fileName);
  try {
    const info = await stat(filePath);
    if (!info.isFile()) return NextResponse.json({ error: "视频文件不存在。" }, { status: 404 });
    const range = request.headers.get("range");
    const headersOut = new Headers({
      "Content-Type": "video/mp4",
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, max-age=3600",
      "Content-Disposition": request.nextUrl.searchParams.get("download") === "1" ? 'attachment; filename="nobe-video.mp4"' : "inline",
    });
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match) return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${info.size}` } });
      const start = match[1] ? Number(match[1]) : 0;
      const end = match[2] ? Math.min(Number(match[2]), info.size - 1) : info.size - 1;
      if (start > end || start >= info.size) return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${info.size}` } });
      const bytes = await readFile(filePath);
      const chunk = bytes.subarray(start, end + 1);
      headersOut.set("Content-Range", `bytes ${start}-${end}/${info.size}`);
      headersOut.set("Content-Length", String(chunk.length));
      return new NextResponse(new Uint8Array(chunk), { status: 206, headers: headersOut });
    }
    const bytes = await readFile(filePath);
    headersOut.set("Content-Length", String(bytes.length));
    return new NextResponse(new Uint8Array(bytes), { headers: headersOut });
  } catch {
    return NextResponse.json({ error: "视频文件暂时无法读取。" }, { status: 404 });
  }
}
