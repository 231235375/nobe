import { encryptSecret } from "@/lib/secret-encryption";

export function encryptAlipayPrivateKey(value: string) {
  return encryptSecret(value, "the Alipay private key");
}
