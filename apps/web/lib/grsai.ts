import { prisma } from "@/lib/prisma";
import { decryptSecret, encryptSecret } from "@/lib/secret-encryption";

export function encryptGrsAIApiKey(value: string) {
  return encryptSecret(value, "the GrsAI API key");
}

export function decryptGrsAIApiKey(value: string) {
  return decryptSecret(value, "the GrsAI API key");
}

export async function getGrsAIApiKey() {
  const setting = await prisma.siteSetting.findUnique({
    where: { id: "global" },
    select: { grsaiApiKeyEncrypted: true },
  });
  if (setting?.grsaiApiKeyEncrypted) {
    try {
      return decryptGrsAIApiKey(setting.grsaiApiKeyEncrypted);
    } catch (error) {
      console.error("Unable to decrypt configured GrsAI API key:", error instanceof Error ? error.message : "Unknown error");
      return null;
    }
  }
  return process.env.GRSAI_API_KEY?.trim() || null;
}
