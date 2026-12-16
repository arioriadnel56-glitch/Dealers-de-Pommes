import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { db } from "./db";
import { log } from "./log";

export const MAX_UPLOAD_BYTES = 6 * 1024 * 1024;
export const IMAGE_TYPES = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" } as const;
export type ImageType = keyof typeof IMAGE_TYPES;
export type Folder = "products" | "categories" | "promotions" | "logo";

const ALLOWED_FORMATS = "jpg,png,webp";

/**
 * Identifiants Cloudinary : soit CLOUDINARY_URL (cloudinary://clé:secret@nom), soit les 3 variables séparées.
 */
function creds() {
  const url = process.env.CLOUDINARY_URL;
  if (url) {
    const m = /^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/.exec(url.trim());
    if (m) return { apiKey: m[1]!, apiSecret: m[2]!, cloudName: m[3]! };
  }
  const { CLOUDINARY_CLOUD_NAME: cloudName, CLOUDINARY_API_KEY: apiKey, CLOUDINARY_API_SECRET: apiSecret } = process.env;
  if (!cloudName || !apiKey || !apiSecret) throw new Error("Variables Cloudinary manquantes (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET).");
  return { cloudName, apiKey, apiSecret };
}

export function cloudinaryConfigured() {
  try { creds(); return true; } catch { return false; }
}

/** Signature Cloudinary : SHA-1 des paramètres triés + secret. */
function sign(params: Record<string, string | number>, secret: string) {
  const base = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
  return createHash("sha1").update(base + secret).digest("hex");
}

const basicAuth = () => { const c = creds(); return `Basic ${Buffer.from(`${c.apiKey}:${c.apiSecret}`).toString("base64")}`; };
const api = (path: string) => `https://api.cloudinary.com/v1_1/${creds().cloudName}${path}`;

/** `key` = public_id Cloudinary (ex. products/<uuid>). f_auto/q_auto : format et qualité optimisés à la livraison. */
export const publicUrl = (key: string) => `https://res.cloudinary.com/${creds().cloudName}/image/upload/f_auto,q_auto/${key}`;

/**
 * Paramètres signés pour un envoi direct du navigateur vers Cloudinary.
 * Le secret reste sur le serveur ; la signature expire vite et impose le nom et les formats autorisés.
 */
export async function signUpload(folder: Folder) {
  const { apiKey, apiSecret, cloudName } = creds();
  const key = `${folder}/${randomUUID()}`;
  await db.pendingUpload.create({ data: { key } });
  const timestamp = Math.floor(Date.now() / 1000);
  const toSign = { allowed_formats: ALLOWED_FORMATS, public_id: key, timestamp };
  return {
    key,
    url: `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    fields: { ...toSign, api_key: apiKey, signature: sign(toSign, apiSecret) },
  };
}

/** Vérifie auprès de Cloudinary que le fichier existe, est bien une image autorisée et de taille raisonnable. */
export async function verifyUpload(folder: Folder, key: string) {
  const pattern = new RegExp(`^${folder}/[0-9a-f-]{36}$`);
  if (!pattern.test(key)) throw new Error("Fichier refusé.");
  const pending = await db.pendingUpload.findUnique({ where: { key } });
  if (!pending) throw new Error("Téléversement inconnu ou expiré.");
  const res = await fetch(api(`/resources/image/upload/${key}`), { headers: { Authorization: basicAuth() }, cache: "no-store" });
  if (!res.ok) throw new Error("Ce fichier n'est pas une image valide.");
  const info = (await res.json()) as { bytes?: number; format?: string };
  if (!info.format || !ALLOWED_FORMATS.split(",").includes(info.format) || !info.bytes || info.bytes > MAX_UPLOAD_BYTES) {
    await removeObjects([key]);
    throw new Error("Ce fichier n'est pas une image valide.");
  }
  return publicUrl(key);
}

export const consumeUploads = (keys: string[]) => db.pendingUpload.deleteMany({ where: { key: { in: keys } } });

export async function removeObjects(keys: (string | null | undefined)[]) {
  const list = keys.filter((k): k is string => Boolean(k));
  if (!list.length) return;
  try {
    // L'API Admin accepte 100 identifiants par appel ; invalidate vide aussi le cache du CDN.
    for (let i = 0; i < list.length; i += 100) {
      const qs = new URLSearchParams({ invalidate: "true" });
      for (const id of list.slice(i, i + 100)) qs.append("public_ids[]", id);
      const res = await fetch(api(`/resources/image/upload?${qs}`), { method: "DELETE", headers: { Authorization: basicAuth() } });
      if (!res.ok) throw new Error(`Suppression refusée (HTTP ${res.status})`);
    }
    await db.pendingUpload.deleteMany({ where: { key: { in: list } } });
  } catch (e) {
    // Les clés restent dans la file : le prochain nettoyage réessaiera.
    log.error("cloudinary.delete_failed", e, { keys: list });
    await db.pendingUpload.createMany({ data: list.map((key) => ({ key, createdAt: new Date(0) })), skipDuplicates: true });
  }
}

/** Supprime les fichiers envoyés mais jamais rattachés depuis plus d'une heure. */
export async function cleanupOrphans() {
  if (!cloudinaryConfigured()) return;
  const stale = await db.pendingUpload.findMany({ where: { createdAt: { lt: new Date(Date.now() - 3_600_000) } }, take: 100 });
  await removeObjects(stale.map((s) => s.key));
}

/** Sonde de santé : identifiants valides ? */
export async function checkCloudinary() {
  const res = await fetch(api("/ping"), { headers: { Authorization: basicAuth() }, cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}
