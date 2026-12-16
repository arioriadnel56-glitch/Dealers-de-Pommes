import { NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/auth";
import { log } from "@/lib/log";
import { hit } from "@/lib/rate-limit";
import { IMAGE_TYPES, MAX_UPLOAD_BYTES, cloudinaryConfigured, signUpload } from "@/lib/cloudinary";

const body = z.object({
  folder: z.enum(["products", "categories", "promotions", "logo"]),
  type: z.enum(Object.keys(IMAGE_TYPES) as [keyof typeof IMAGE_TYPES, ...(keyof typeof IMAGE_TYPES)[]]),
  size: z.number().int().min(1).max(MAX_UPLOAD_BYTES),
});

/** Délivre une signature de téléversement Cloudinary (valable quelques minutes) à un administrateur connecté. */
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) return NextResponse.json({ error: "Origine refusée." }, { status: 403 });
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  if (!cloudinaryConfigured()) return NextResponse.json({ error: "Le stockage d'images (Cloudinary) n'est pas configuré." }, { status: 503 });
  if (!(await hit(`upload:${user.id}`, 300, 3600))) return NextResponse.json({ error: "Trop de téléversements, réessayez plus tard." }, { status: 429 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Fichier refusé : formats WebP, JPEG ou PNG, 6 Mo maximum." }, { status: 400 });
  try {
    return NextResponse.json(await signUpload(parsed.data.folder));
  } catch (e) {
    log.error("upload.presign_failed", e);
    return NextResponse.json({ error: "Impossible de préparer le téléversement." }, { status: 500 });
  }
}
