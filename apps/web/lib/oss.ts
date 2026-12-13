import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";

type OssConfig = {
  enabled: boolean;
  region: string | null;
  endpoint: string | null;
  bucket: string | null;
  accessKeyId: string | null;
  accessKeySecretEncrypted: string | null;
  customDomain: string | null;
  pathPrefix: string;
};

function encryptionKey() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("BETTER_AUTH_SECRET must be configured to encrypt OSS credentials.");
  return createHash("sha256").update(secret).digest();
}

function encryptSecret(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64"), cipher.getAuthTag().toString("base64"), encrypted.toString("base64")].join(":");
}

function decryptSecret(value: string) {
  const [version, ivText, tagText, encryptedText] = value.split(":");
  if (version !== "v1" || !ivText || !tagText || !encryptedText) throw new Error("Unsupported encrypted OSS secret format.");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivText, "base64"));
  decipher.setAuthTag(Buffer.from(tagText, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(encryptedText, "base64")), decipher.final()]).toString("utf8");
}

export function encryptOssSecret(value: string) {
  return encryptSecret(value);
}

export async function getOssConfig(includeDisabled = false): Promise<OssConfig | null> {
  const setting = await prisma.siteSetting.findUnique({
    where: { id: "global" },
    select: {
      ossEnabled: true, ossRegion: true, ossEndpoint: true, ossBucket: true,
      ossAccessKeyId: true, ossAccessKeySecretEncrypted: true, ossCustomDomain: true, ossPathPrefix: true,
    },
  });
  if (!setting || (!setting.ossEnabled && !includeDisabled)) return null;
  if (!setting.ossEndpoint || !setting.ossBucket || !setting.ossAccessKeyId || !setting.ossAccessKeySecretEncrypted) {
    throw new Error("阿里云 OSS 配置不完整，请检查地域、Endpoint、Bucket 和密钥。");
  }
  return {
    enabled: setting.ossEnabled,
    region: setting.ossRegion,
    endpoint: setting.ossEndpoint,
    bucket: setting.ossBucket,
    accessKeyId: setting.ossAccessKeyId,
    accessKeySecretEncrypted: setting.ossAccessKeySecretEncrypted,
    customDomain: setting.ossCustomDomain,
    pathPrefix: setting.ossPathPrefix,
  };
}

function objectUrl(config: OssConfig, key: string) {
  const endpointText = config.endpoint!.trim().replace(/^https?:\/\//, "").replace(/\/$/, "");
  const endpoint = new URL("https://" + endpointText);
  const host = endpoint.hostname.startsWith(config.bucket + ".") ? endpoint.hostname : config.bucket + "." + endpoint.hostname;
  const port = endpoint.port ? ":" + endpoint.port : "";
  const encodedKey = key.split("/").map(encodeURIComponent).join("/");
  return { url: new URL("https://" + host + port + "/" + encodedKey), host, resource: "/" + config.bucket + "/" + key };
}

function authorization(config: OssConfig, method: string, key: string, contentType = "", extraHeaders: Record<string, string> = {}) {
  const url = objectUrl(config, key);
  const date = new Date().toUTCString();
  const canonicalOssHeaders = Object.entries(extraHeaders)
    .map(([name, value]) => [name.toLowerCase().trim(), value.trim()] as const)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, value]) => name + ":" + value + "\n").join("");
  const stringToSign = [method, "", contentType, date, canonicalOssHeaders + url.resource].join("\n");
  const secret = decryptSecret(config.accessKeySecretEncrypted!);
  const signature = createHmac("sha1", secret).update(stringToSign).digest("base64");
  return { ...url, date, headers: { Date: date, ...(contentType ? { "Content-Type": contentType } : {}), ...extraHeaders, Authorization: "OSS " + config.accessKeyId + ":" + signature } };
}

export async function uploadOssObject(key: string, bytes: Buffer, contentType: string) {
  const config = await getOssConfig();
  if (!config) return null;
  const signed = authorization(config, "PUT", key, contentType);
  const response = await fetch(signed.url, { method: "PUT", headers: signed.headers, body: new Uint8Array(bytes), signal: AbortSignal.timeout(60000), cache: "no-store" });
  if (!response.ok) throw new Error("阿里云 OSS 上传失败：" + response.status + " " + (await response.text().catch(() => "")).slice(0, 300));
  return key;
}

export async function getOssObject(key: string) {
  const config = await getOssConfig();
  if (!config) throw new Error("阿里云 OSS 未启用。");
  const signed = authorization(config, "GET", key);
  const response = await fetch(signed.url, { method: "GET", headers: signed.headers, signal: AbortSignal.timeout(30000), cache: "no-store" });
  if (!response.ok) throw new Error("阿里云 OSS 读取失败：" + response.status);
  return { bytes: Buffer.from(await response.arrayBuffer()), contentType: response.headers.get("content-type") || "application/octet-stream" };
}

export async function deleteOssObject(key: string) {
  const config = await getOssConfig(true);
  if (!config) return;
  const signed = authorization(config, "DELETE", key);
  const response = await fetch(signed.url, { method: "DELETE", headers: signed.headers, signal: AbortSignal.timeout(30000), cache: "no-store" });
  if (!response.ok && response.status !== 404) throw new Error("阿里云 OSS 删除失败：" + response.status);
}

export async function testOssConnection(input: { endpoint: string; bucket: string; accessKeyId: string; accessKeySecret: string }) {
  const config: OssConfig = {
    enabled: true, region: null, endpoint: input.endpoint, bucket: input.bucket,
    accessKeyId: input.accessKeyId, accessKeySecretEncrypted: encryptSecret(input.accessKeySecret),
    customDomain: null, pathPrefix: "nobe",
  };
  const key = "nobe-connection-test/" + randomBytes(12).toString("hex") + ".txt";
  const signed = authorization(config, "PUT", key, "text/plain");
  const put = await fetch(signed.url, { method: "PUT", headers: signed.headers, body: "Nobe OSS connection test", signal: AbortSignal.timeout(15000), cache: "no-store" });
  if (!put.ok) throw new Error("OSS 测试上传失败：" + put.status + " " + (await put.text().catch(() => "")).slice(0, 250));
  const deleteSigned = authorization(config, "DELETE", key);
  const del = await fetch(deleteSigned.url, { method: "DELETE", headers: deleteSigned.headers, signal: AbortSignal.timeout(15000), cache: "no-store" });
  if (!del.ok) throw new Error("测试文件已上传，但删除测试文件失败：" + del.status);
  return true;
}

export async function getPublicOssObjectUrl(key: string) {
  const config = await getOssConfig();
  if (!config) throw new Error("BananaAPI 需要可公开访问的 OSS 图片地址，请先启用并配置阿里云 OSS。");
  const encodedKey = key.split("/").map(encodeURIComponent).join("/");
  if (config.customDomain?.trim()) {
    const domain = config.customDomain.trim().replace("https://", "").replace("http://", "").replace(/\/+$/, "");
    return "https://" + domain + "/" + encodedKey;
  }
  const signed = objectUrl(config, key);
  const expires = Math.floor(Date.now() / 1000) + 3600;
  const secret = decryptSecret(config.accessKeySecretEncrypted!);
  const signature = createHmac("sha1", secret).update(["GET", "", "", String(expires), signed.resource].join("\n")).digest("base64");
  signed.url.searchParams.set("OSSAccessKeyId", config.accessKeyId!);
  signed.url.searchParams.set("Expires", String(expires));
  signed.url.searchParams.set("Signature", signature);
  return signed.url.toString();
}

export function buildOssImageKey(userId: string, imageId: string, suffix: string, pathPrefix = "nobe") {
  const prefix = pathPrefix.trim().replace(/^\/+|\/+$/g, "") || "nobe";
  return [prefix, userId, imageId + "-" + suffix].join("/");
}
