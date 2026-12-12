import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { encryptOssSecret, testOssConnection } from "@/lib/oss";

export const runtime = "nodejs";

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return false;
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { email: true, role: true } });
  const configured = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return user?.role === "admin" || (!!configured && user?.email.toLowerCase() === configured);
}

export async function GET() {
  if (!await requireAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const setting = await prisma.siteSetting.findUnique({
    where: { id: "global" },
    select: { ossEnabled: true, ossRegion: true, ossEndpoint: true, ossBucket: true, ossAccessKeyId: true, ossAccessKeySecretEncrypted: true, ossCustomDomain: true, ossPathPrefix: true },
  });
  return NextResponse.json({
    enabled: setting?.ossEnabled ?? false,
    region: setting?.ossRegion ?? "",
    endpoint: setting?.ossEndpoint ?? "",
    bucket: setting?.ossBucket ?? "",
    accessKeyId: setting?.ossAccessKeyId ?? "",
    secretConfigured: !!setting?.ossAccessKeySecretEncrypted,
    customDomain: setting?.ossCustomDomain ?? "",
    pathPrefix: setting?.ossPathPrefix ?? "nobe",
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "无效的配置参数" }, { status: 400 });
  const enabled = body.enabled === true;
  const region = typeof body.region === "string" ? body.region.trim() : "";
  const endpoint = typeof body.endpoint === "string" ? body.endpoint.trim().replace(/^https?:\/\//, "").replace(/\/$/, "") : "";
  const bucket = typeof body.bucket === "string" ? body.bucket.trim() : "";
  const accessKeyId = typeof body.accessKeyId === "string" ? body.accessKeyId.trim() : "";
  const accessKeySecret = typeof body.accessKeySecret === "string" ? body.accessKeySecret.trim() : "";
  const customDomain = typeof body.customDomain === "string" ? body.customDomain.trim().replace(/^https?:\/\//, "").replace(/\/$/, "") : "";
  const pathPrefix = typeof body.pathPrefix === "string" ? body.pathPrefix.trim().replace(/^\/+|\/+$/g, "") : "nobe";
  const current = await prisma.siteSetting.findUnique({ where: { id: "global" }, select: { ossAccessKeySecretEncrypted: true } });
  if (enabled && (!region || !endpoint || !bucket || !accessKeyId || (!accessKeySecret && !current?.ossAccessKeySecretEncrypted))) {
    return NextResponse.json({ error: "启用 OSS 前，请完整填写地域、Endpoint、Bucket、AccessKey ID 和 AccessKey Secret。" }, { status: 400 });
  }
  if (endpoint && (!/^[a-zA-Z0-9.-]+(?::\d+)?$/.test(endpoint) || endpoint.includes(".."))) {
    return NextResponse.json({ error: "Endpoint 格式不正确，请填写阿里云 OSS Endpoint 主机名。" }, { status: 400 });
  }
  if (bucket && !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket)) {
    return NextResponse.json({ error: "Bucket 名称格式不正确。" }, { status: 400 });
  }
  if (accessKeyId.length > 200 || accessKeySecret.length > 500 || customDomain.length > 255 || pathPrefix.length > 120) {
    return NextResponse.json({ error: "配置内容超出长度限制。" }, { status: 400 });
  }
  let encryptedSecret = current?.ossAccessKeySecretEncrypted ?? null;
  if (body.clearSecret === true) encryptedSecret = null;
  if (accessKeySecret) {
    try { encryptedSecret = encryptOssSecret(accessKeySecret); }
    catch { return NextResponse.json({ error: "服务器加密配置不可用，请检查 BETTER_AUTH_SECRET。" }, { status: 503 }); }
  }
  const setting = await prisma.siteSetting.upsert({
    where: { id: "global" },
    create: { id: "global", ossEnabled: enabled, ossRegion: region || null, ossEndpoint: endpoint || null, ossBucket: bucket || null, ossAccessKeyId: accessKeyId || null, ossAccessKeySecretEncrypted: encryptedSecret, ossCustomDomain: customDomain || null, ossPathPrefix: pathPrefix || "nobe" },
    update: { ossEnabled: enabled, ossRegion: region || null, ossEndpoint: endpoint || null, ossBucket: bucket || null, ossAccessKeyId: accessKeyId || null, ossAccessKeySecretEncrypted: encryptedSecret, ossCustomDomain: customDomain || null, ossPathPrefix: pathPrefix || "nobe" },
    select: { ossEnabled: true, ossAccessKeySecretEncrypted: true },
  });
  return NextResponse.json({ success: true, enabled: setting.ossEnabled, secretConfigured: !!setting.ossAccessKeySecretEncrypted });
}

export async function POST(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => null);
  const endpoint = typeof body?.endpoint === "string" ? body.endpoint.trim() : "";
  const bucket = typeof body?.bucket === "string" ? body.bucket.trim() : "";
  const accessKeyId = typeof body?.accessKeyId === "string" ? body.accessKeyId.trim() : "";
  const accessKeySecret = typeof body?.accessKeySecret === "string" ? body.accessKeySecret.trim() : "";
  if (!endpoint || !bucket || !accessKeyId || !accessKeySecret) {
    return NextResponse.json({ error: "连通性测试需要填写 Endpoint、Bucket、AccessKey ID 和 AccessKey Secret。" }, { status: 400 });
  }
  try {
    await testOssConnection({ endpoint, bucket, accessKeyId, accessKeySecret });
    return NextResponse.json({ success: true, message: "OSS 连接成功，测试文件已自动删除。" });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "OSS 连接测试失败。" }, { status: 502 });
  }
}
