import { prisma } from "@/lib/prisma";
import { decryptSecret, encryptSecret } from "@/lib/secret-encryption";

export function encryptBananaApiKey(value: string) {
  return encryptSecret(value, "the Banana API key");
}

export async function getBananaApiKey() {
  const setting = await prisma.siteSetting.findUnique({ where: { id: "global" }, select: { bananaApiKeyEncrypted: true } });
  if (!setting?.bananaApiKeyEncrypted) return null;
  try {
    return decryptSecret(setting.bananaApiKeyEncrypted, "the Banana API key");
  } catch (error) {
    console.error("Unable to decrypt Banana API key:", error instanceof Error ? error.message : "Unknown error");
    return null;
  }
}
