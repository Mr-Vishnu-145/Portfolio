import crypto from "node:crypto";
import type { CookieOptions } from "express";

const SCRYPT_KEYLEN = 64;
const SCRYPT_PREFIX = "scrypt";

/**
 * Hashes a plaintext password using scrypt with a random 16-byte salt.
 * Format: scrypt$<saltHex>$<derivedHex>
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(password, salt, SCRYPT_KEYLEN, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
  return `${SCRYPT_PREFIX}$${salt}$${derived.toString("hex")}`;
}

/**
 * Constant-time password verification against a stored scrypt hash.
 */
export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  if (!password || !storedHash) return false;
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== SCRYPT_PREFIX) return false;

  const [, salt, keyHex] = parts;
  if (!salt || !keyHex || !/^[0-9a-f]+$/i.test(keyHex)) return false;

  const expectedKey = Buffer.from(keyHex, "hex");
  if (expectedKey.length !== SCRYPT_KEYLEN) return false;

  const derivedKey = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(password, salt, SCRYPT_KEYLEN, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });

  if (derivedKey.length !== expectedKey.length) return false;
  return crypto.timingSafeEqual(derivedKey, expectedKey);
}

/**
 * Constant-time string comparison (hashes both inputs first so lengths always match).
 */
export function constantTimeStringEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a, "utf8").digest();
  const hashB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/**
 * Generates an opaque, cryptographically strong session token for the HttpOnly cookie.
 */
export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

/**
 * Stores only the server-secret-bound HMAC-SHA256 digest of session tokens in the database.
 */
export function hashSessionToken(token: string, sessionSecret: string): string {
  return crypto
    .createHmac("sha256", sessionSecret)
    .update(token, "utf8")
    .digest("hex");
}

/**
 * Builds HttpOnly session cookie options.
 * Cross-origin GitHub Pages -> Render HTTPS requires SameSite=None and Secure=true in production.
 */
export function createSessionCookieOptions(
  isProduction: boolean,
  maxAgeMs: number
): CookieOptions {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
    maxAge: maxAgeMs,
  };
}
