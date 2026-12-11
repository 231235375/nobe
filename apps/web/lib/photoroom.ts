import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";

function encryptionKey() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("BETTER_AUTH_SECRET must be configured to encrypt the Photoroom API key.");
  return createHash("sha256").update(secret).digest();
}

export function encryptPhotoroomApiKey(value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64"), cipher.getAuthTag().toString("base64"), encrypted.toString("base64")].join(":");
}

function decryptPhotoroomApiKey(value: string) {
  const [version, ivText, tagText, encryptedText] = value.split(":");
  if (version !== "v1" || !ivText || !tagText || !encryptedText) throw new Error("Unsupported encrypted Photoroom API key format.");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivText, "base64"));
  decipher.setAuthTag(Buffer.from(tagText, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(encryptedText, "base64")), decipher.final()]).toString("utf8");
}

export async function getPhotoroomApiKey() {
  const setting = await prisma.siteSetting.findUnique({
    where: { id: "global" },
    select: { photoroomApiKeyEncrypted: true },
  });
  if (setting?.photoroomApiKeyEncrypted) {
    try {
      return decryptPhotoroomApiKey(setting.photoroomApiKeyEncrypted);
    } catch (error) {
      console.error("Unable to decrypt configured Photoroom API key:", error instanceof Error ? error.message : "Unknown error");
      return null;
    }
  }
  return process.env.PHOTOROOM_API_KEY?.trim() || null;
}
