import "server-only";
import { DeleteObjectsCommand, GetObjectCommand, HeadBucketCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";
import { db } from "./db";
import { log } from "./log";

export const MAX_UPLOAD_BYTES = 6 * 1024 * 1024;
export const IMAGE_TYPES = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" } as const;
export type ImageType = keyof typeof IMAGE_TYPES;
export type Folder = "products" | "categories" | "promotions" | "logo";

// Stockage compatible S3 : Supabase Storage (STORAGE_*) ou Cloudflare R2 (R2_*, ancien nommage conservé).
const opt = (name: string) => process.env[`STORAGE_${name}`] || process.env[`R2_${name}`];
function env(name: string) {
  const v = opt(name);
  if (!v) throw new Error(`Variable d'environnement manquante : STORAGE_${name}`);
  return v;
}

export const r2Configured = () =>
  Boolean((opt("ENDPOINT") || process.env.R2_ACCOUNT_ID) && opt("ACCESS_KEY_ID") && opt("SECRET_ACCESS_KEY") && opt("BUCKET") && opt("PUBLIC_BASE_URL"));

let client: S3Client | undefined;
function s3() {
  return (client ??= new S3Client({
    region: opt("REGION") || "auto",
    endpoint: opt("ENDPOINT") || `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    forcePathStyle: true,
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
    credentials: { accessKeyId: env("ACCESS_KEY_ID"), secretAccessKey: env("SECRET_ACCESS_KEY") },
  }));
}

export const publicUrl = (key: string) => `${env("PUBLIC_BASE_URL").replace(/\/+$/, "")}/${key}`;

/** URL temporaire (5 min) liée au type et à la taille exacte du fichier. */
export async function presignUpload(folder: Folder, type: ImageType, size: number) {
  const key = `${folder}/${randomUUID()}.${IMAGE_TYPES[type]}`;
  await db.pendingUpload.create({ data: { key } });
  const url = await getSignedUrl(
    s3(),
    new PutObjectCommand({ Bucket: env("BUCKET"), Key: key, ContentType: type, ContentLength: size }),
    { expiresIn: 300, signableHeaders: new Set(["content-type", "content-length"]) },
  );
  return { key, url };
}

export function sniffImage(b: Uint8Array): ImageType | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  const s = String.fromCharCode(...b.slice(0, 12));
  if (s.startsWith("RIFF") && s.slice(8, 12) === "WEBP") return "image/webp";
  return null;
}

/** Vérifie le contenu réel du fichier reçu par R2 avant de l'enregistrer. */
export async function verifyUpload(folder: Folder, key: string) {
  const pattern = new RegExp(`^${folder}/[0-9a-f-]{36}\\.(webp|jpg|png)$`);
  if (!pattern.test(key)) throw new Error("Fichier refusé.");
  const pending = await db.pendingUpload.findUnique({ where: { key } });
  if (!pending) throw new Error("Téléversement inconnu ou expiré.");
  const res = await s3().send(new GetObjectCommand({ Bucket: env("BUCKET"), Key: key, Range: "bytes=0-15" }));
  const head = await res.Body!.transformToByteArray();
  const total = Number(res.ContentRange?.split("/")[1] ?? res.ContentLength ?? 0);
  if (!sniffImage(head) || total <= 0 || total > MAX_UPLOAD_BYTES) {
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
    const out = await s3().send(new DeleteObjectsCommand({ Bucket: env("BUCKET"), Delete: { Objects: list.map((Key) => ({ Key })) } }));
    const failed = new Set((out.Errors ?? []).map((e) => e.Key));
    if (failed.size) throw new Error(`Suppression refusée : ${[...failed].join(", ")}`);
    await db.pendingUpload.deleteMany({ where: { key: { in: list } } });
  } catch (e) {
    // Les clés restent dans la file : le prochain nettoyage réessaiera.
    log.error("r2.delete_failed", e, { keys: list });
    await db.pendingUpload.createMany({ data: list.map((key) => ({ key, createdAt: new Date(0) })), skipDuplicates: true });
  }
}

/** Supprime les fichiers envoyés mais jamais rattachés depuis plus d'une heure. */
export async function cleanupOrphans() {
  if (!r2Configured()) return;
  const stale = await db.pendingUpload.findMany({ where: { createdAt: { lt: new Date(Date.now() - 3_600_000) } }, take: 100 });
  await removeObjects(stale.map((s) => s.key));
}

export const checkBucket = () => s3().send(new HeadBucketCommand({ Bucket: env("BUCKET") }));
