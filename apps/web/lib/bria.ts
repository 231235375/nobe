import { prisma } from "@/lib/prisma";
import { decryptSecret, encryptSecret } from "@/lib/secret-encryption";

export function encryptBriaApiKey(value: string) {
  return encryptSecret(value, "the Bria API key");
}

export async function getBriaApiKey() {
  const setting = await prisma.siteSetting.findUnique({
    where: { id: "global" },
    select: { briaApiKeyEncrypted: true },
  });
  if (setting?.briaApiKeyEncrypted) {
    try {
      return decryptSecret(setting.briaApiKeyEncrypted, "the Bria API key");
    } catch (error) {
      console.error("Unable to decrypt configured Bria API key:", error instanceof Error ? error.message : "Unknown error");
      return null;
    }
  }
  return process.env.BRIA_API_KEY?.trim() || null;
}
