"use client";
// Compression côté navigateur puis envoi direct vers Cloudinary avec une signature temporaire délivrée par le serveur.

export type Folder = "products" | "categories" | "promotions" | "logo";
export const MAX_RAW_BYTES = 30 * 1024 * 1024;

async function decode(file: File) {
  try { return await createImageBitmap(file, { imageOrientation: "from-image" }); }
  catch {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => reject(new Error("Image illisible. Utilisez un fichier JPEG, PNG ou WebP."));
      img.src = url;
    });
  }
}

export async function compress(file: File, maxSide: number, quality = 0.82, transparent = false): Promise<Blob> {
  if (!file.type.startsWith("image/")) throw new Error("Ce fichier n'est pas une image.");
  if (file.size > MAX_RAW_BYTES) throw new Error("Image trop lourde (30 Mo maximum).");
  const src = await decode(file);
  const w = "naturalWidth" in src ? src.naturalWidth : src.width;
  const h = "naturalHeight" in src ? src.naturalHeight : src.height;
  const scale = Math.min(1, maxSide / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const ctx = canvas.getContext("2d")!;
  if (!transparent) { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height); } // les logos gardent leur fond transparent
  ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
  const toBlob = (type: string) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, quality));
  let blob = await toBlob("image/webp");
  if (!blob || blob.type !== "image/webp") blob = await toBlob(transparent ? "image/png" : "image/jpeg");
  if (!blob) throw new Error("Compression impossible sur cet appareil.");
  return blob;
}

export async function uploadBlob(folder: Folder, blob: Blob): Promise<string> {
  const res = await fetch("/api/admin/uploads", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ folder, type: blob.type, size: blob.size }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Téléversement refusé.");
  const form = new FormData();
  for (const [k, v] of Object.entries(data.fields as Record<string, string | number>)) form.append(k, String(v));
  form.append("file", blob);
  const put = await fetch(data.url, { method: "POST", body: form });
  if (!put.ok) throw new Error("Échec de l'envoi vers Cloudinary. Vérifiez les clés Cloudinary.");
  return data.key as string;
}
