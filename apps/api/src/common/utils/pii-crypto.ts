import { createCipheriv, createDecipheriv, randomBytes } from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const TAG_BYTES = 16;

/** Returns the 32-byte key, or null when it is missing or malformed. Callers must fail closed. */
export function parsePiiKey(keyHex: string | undefined): Buffer | null {
  return keyHex && /^[0-9a-fA-F]{64}$/.test(keyHex) ? Buffer.from(keyHex, "hex") : null;
}

export function encryptPii(value: string, key: Buffer): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv, { authTagLength: TAG_BYTES });
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return `v1:${iv.toString("hex")}:${cipher.getAuthTag().toString("hex")}:${encrypted.toString("hex")}`;
}

/**
 * Authenticated decryption; throws on tampering or a wrong key.
 * No endpoint calls this: contact retrieval is deliberately unavailable.
 */
export function decryptPii(payload: string, key: Buffer): string {
  const [version, iv, tag, data, extra] = payload.split(":");
  if (version !== "v1" || !iv || !tag || data === undefined || extra !== undefined) throw new Error("Unsupported ciphertext.");
  const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(iv, "hex"), { authTagLength: TAG_BYTES });
  decipher.setAuthTag(Buffer.from(tag, "hex"));
  return Buffer.concat([decipher.update(Buffer.from(data, "hex")), decipher.final()]).toString("utf8");
}
