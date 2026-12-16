import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

// Format partagé avec scripts/create-admin.mjs : scrypt$<sel>$<hash>
const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) => {
    const options: ScryptOptions = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
    scrypt(password, salt, 64, options, (err, key) => (err ? reject(err) : resolve(key)));
  });

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("base64")}$${(await derive(password, salt)).toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const actual = await derive(password, Buffer.from(salt, "base64"));
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
