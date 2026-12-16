"use client";
import { useRef, useState } from "react";
import { compress, uploadBlob, type Folder } from "@/lib/client-upload";
import { IconCamera, IconImage } from "../icons";

const SHAPES = {
  square: "size-24 rounded-2xl",
  wide: "h-24 w-44 rounded-2xl",
  logo: "h-20 w-40 rounded-2xl [background:conic-gradient(#f4f5f7_25%,#fff_0_50%,#f4f5f7_0_75%,#fff_0)_0_0/14px_14px]",
} as const;

/**
 * Une seule image (catégorie, promotion, logo). Champs envoyés : imageKey (nouveau fichier) et removeImage.
 * `shape` règle la forme de l'aperçu ; `hint` indique la taille conseillée.
 */
export function ImageField({ folder, current, label = "Image", hint, shape = "square", transparent = false, onBusy, size = 1400 }: {
  folder: Folder; current?: string | null; label?: string; hint?: string; shape?: keyof typeof SHAPES; transparent?: boolean; onBusy?: (b: boolean) => void; size?: number;
}) {
  const [preview, setPreview] = useState(current ?? "");
  const [key, setKey] = useState("");
  const [removed, setRemoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const shown = preview && !removed;

  async function choose(file?: File) {
    if (!file) return;
    setErr(""); setBusy(true); onBusy?.(true);
    try {
      const blob = await compress(file, size, 0.84, transparent);
      setPreview(URL.createObjectURL(blob));
      setKey(await uploadBlob(folder, blob));
      setRemoved(false);
    } catch (e) { setErr(e instanceof Error ? e.message : "Échec de l'envoi."); setPreview(current ?? ""); }
    finally { setBusy(false); onBusy?.(false); if (input.current) input.current.value = ""; }
  }

  return (
    <div>
      <span className="label">{label}</span>
      <input type="hidden" name="imageKey" value={key} />
      <input type="hidden" name="removeImage" value={removed ? "1" : ""} />
      <div className="flex items-center gap-4">
        <div className={`relative grid shrink-0 place-items-center overflow-hidden border border-line bg-soft text-muted ${SHAPES[shape]}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {shown ? <img src={preview} alt="" className={`absolute inset-0 size-full ${shape === "logo" ? "object-contain p-2" : "object-cover"}`} /> : <IconImage />}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={() => input.current?.click()} className="btn-ghost min-h-10 px-4"><IconCamera className="size-4" />{busy ? "Envoi…" : shown ? "Remplacer" : "Choisir"}</button>
          {shown && <button type="button" onClick={() => { setRemoved(true); setKey(""); }} className="btn-danger min-h-10 px-4">Retirer</button>}
        </div>
      </div>
      {hint && <p className="mt-2 text-xs text-muted">{hint}</p>}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" hidden onChange={(e) => choose(e.target.files?.[0])} />
      {err && <p role="alert" className="mt-2 text-sm text-red-600">{err}</p>}
    </div>
  );
}
