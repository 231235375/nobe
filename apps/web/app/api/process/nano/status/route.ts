import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getGrsAIApiKey } from "@/lib/grsai";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const localTaskId = request.nextUrl.searchParams.get("taskId");
  if (!localTaskId || localTaskId.length > 140) {
    return NextResponse.json({ error: "缺少有效的任务 ID。" }, { status: 400 });
  }

  const task = await prisma.nanoProcessingTask.findUnique({
    where: { userId_localTaskId: { userId: session.user.id, localTaskId } },
    select: { id: true, localTaskId: true, providerTaskId: true, status: true, resultUrlsJson: true, error: true, createdAt: true, updatedAt: true },
  });
  if (!task) return NextResponse.json({ error: "未找到该任务。" }, { status: 404 });
  if (["succeeded", "saved", "failed"].includes(task.status)) {
    return NextResponse.json({ task: { ...task, resultUrls: task.resultUrlsJson ? JSON.parse(task.resultUrlsJson) : [] } });
  }

  const apiKey = await getGrsAIApiKey();
  if (!apiKey) return NextResponse.json({ error: "GrsAI API 尚未配置。" }, { status: 503 });

  try {
    const response = await fetch(`https://grsaiapi.com/v1/api/result?id=${encodeURIComponent(task.providerTaskId)}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
    if (!response.ok) {
      return NextResponse.json({ task: { ...task, resultUrls: [] }, warning: "暂时无法连接 GrsAI，任务记录和积分状态保持不变。" }, { status: 200 });
    }
    const result = await response.json() as {
      status?: string;
      results?: ({ url?: string } | string)[];
      error?: string | { message?: string };
    };
    const status = (result.status || "processing").toLowerCase();
    const resultUrls = (result.results || []).map((item) => typeof item === "string" ? item : item?.url).filter((url): url is string => typeof url === "string" && url.startsWith("https://"));
    const failed = ["failed", "error", "cancelled"].includes(status);
    const completed = status === "succeeded" && resultUrls.length > 0;
    const updated = await prisma.nanoProcessingTask.update({
      where: { id: task.id },
      data: {
        status: completed ? "succeeded" : failed ? "failed" : "processing",
        resultUrlsJson: completed ? JSON.stringify(resultUrls) : undefined,
        error: failed ? (typeof result.error === "string" ? result.error : result.error?.message || status).slice(0, 1000) : null,
      },
      select: { id: true, localTaskId: true, providerTaskId: true, status: true, resultUrlsJson: true, error: true, createdAt: true, updatedAt: true },
    });
    return NextResponse.json({ task: { ...updated, resultUrls: updated.resultUrlsJson ? JSON.parse(updated.resultUrlsJson) : [] } });
  } catch (error) {
    console.error("Nano task status lookup failed:", error);
    return NextResponse.json({ task: { ...task, resultUrls: [] }, warning: "查询暂时失败，任务记录和积分状态保持不变。" });
  }
}
