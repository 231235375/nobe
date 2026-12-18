import { prisma } from "@/lib/prisma";
import { encryptGrsAIApiKey, decryptGrsAIApiKey } from "@/lib/grsai";

export function encryptMinimaxH3ApiKey(value: string) {
  return encryptGrsAIApiKey(value);
}

export async function getMinimaxH3ApiKey() {
  const setting = await prisma.siteSetting.findUnique({
    where: { id: "global" },
    select: { minimaxH3ApiKeyEncrypted: true },
  });
  if (setting?.minimaxH3ApiKeyEncrypted) {
    try {
      return decryptGrsAIApiKey(setting.minimaxH3ApiKeyEncrypted);
    } catch (error) {
      console.error("Unable to decrypt video API key:", error instanceof Error ? error.message : "Unknown error");
      return null;
    }
  }
  return process.env.MINIMAX_H3_API_KEY?.trim() || null;
}
