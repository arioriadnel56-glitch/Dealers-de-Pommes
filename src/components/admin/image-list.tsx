"use client";
import { useRef, useState } from "react";
import { compress, uploadBlob } from "@/lib/client-upload";
import { IconCamera, IconImage, IconPlus, IconTrash } from "../icons";

export type ImageItem = { uid: string; id?: string; key?: string; thumbKey?: string; preview: string; error?: string };
const MAX = 10;

/** Photos du produit : plusieurs fichiers, caméra, aperçu, photo principale = la première, ordre modifiable. */
export function ImageList({ initial, onBusy }: { initial: { id: string; key: string; thumbKey: string; thumbUrl: string }[]; onBusy?: (b: boolean) => void }) {
  const [items, setItems] = useState<ImageItem[]>(initial.map((i) => ({ uid: i.id, id: i.id, key: i.key, thumbKey: i.thumbKey, preview: i.thumbUrl })));
  const [busy, setBusy] = useState(0);
  const [msg, setMsg] = useState("");
  const pick = useRef<HTMLInputElement>(null);
  const cam = useRef<HTMLInputElement>(null);

  const bump = (d: number) => setBusy((b) => { const n = b + d; onBusy?.(n > 0); return n; });

  async function add(files: FileList | null) {
    if (!files) return;
    setMsg("");
    const list = [...files].slice(0, Math.max(0, MAX - items.length));
    if (files.length > list.length) setMsg(`${MAX} photos maximum par produit.`);
    for (const file of list) {
      const uid = crypto.randomUUID();
      bump(1);
      try {
        const [full, thumb] = await Promise.all([compress(file, 1600, 0.82), compress(file, 480, 0.78)]);
        setItems((s) => [...s, { uid, preview: URL.createObjectURL(thumb) }]);
        const [key, thumbKey] = await Promise.all([uploadBlob("products", full), uploadBlob("products", thumb)]);
        setItems((s) => s.map((i) => (i.uid === uid ? { ...i, key, thumbKey } : i)));
      } catch (e) {
        const error = e instanceof Error ? e.message : "Échec de l'envoi.";
        setItems((s) => (s.some((i) => i.uid === uid) ? s.map((i) => (i.uid === uid ? { ...i, error } : i)) : s));
        setMsg(error);
      } finally { bump(-1); }
    }
    if (pick.current) pick.current.value = "";
    if (cam.current) cam.current.value = "";
  }

  const move = (from: number, to: number) => setItems((s) => { const n = [...s]; const [x] = n.splice(from, 1); n.splice(to, 0, x!); return n; });
  const payload = items.filter((i) => i.key && i.thumbKey).map((i) => ({ id: i.id, key: i.key, thumbKey: i.thumbKey }));

  return (
    <div>
      <input type="hidden" name="images" value={JSON.stringify(payload)} />
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5">
        {items.map((it, n) => (
          <div key={it.uid} className={`relative aspect-square overflow-hidden rounded-xl bg-soft ring-2 ${it.error ? "ring-red-400" : n === 0 ? "ring-brand" : "ring-transparent"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={it.preview} alt={`Photo ${n + 1}`} className={`size-full object-cover ${it.key || it.error ? "" : "opacity-50"}`} />
            {!it.key && !it.error && <span className="absolute inset-0 grid place-items-center text-xs font-bold">Envoi…</span>}
            {n === 0 && it.key && <span className="chip absolute left-1.5 top-1.5 bg-brand text-white">Principale</span>}
            <div className="absolute inset-x-1 bottom-1 flex justify-between gap-1">
              {n > 0 ? <button type="button" onClick={() => move(n, 0)} className="rounded-lg bg-white/95 px-2 py-1.5 text-[11px] font-bold shadow">★ Principale</button> : <span />}
              <button type="button" aria-label="Supprimer la photo" onClick={() => setItems((s) => s.filter((x) => x.uid !== it.uid))} className="grid size-8 place-items-center rounded-lg bg-white/95 text-red-600 shadow"><IconTrash className="size-4" /></button>
            </div>
            <div className="absolute inset-x-1 top-1 flex justify-end gap-1">
              {n > 1 && <button type="button" aria-label="Avancer" onClick={() => move(n, n - 1)} className="size-7 rounded-lg bg-white/95 text-xs font-bold shadow">←</button>}
              {n < items.length - 1 && n > 0 && <button type="button" aria-label="Reculer" onClick={() => move(n, n + 1)} className="size-7 rounded-lg bg-white/95 text-xs font-bold shadow">→</button>}
            </div>
          </div>
        ))}
        {items.length < MAX && (
          <div className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-line bg-white p-2 text-center">
            <div className="grid gap-2">
              <button type="button" onClick={() => cam.current?.click()} className="btn-primary min-h-10 px-3 text-xs"><IconCamera className="size-4" />Photo</button>
              <button type="button" onClick={() => pick.current?.click()} className="btn-ghost min-h-10 px-3 text-xs"><IconImage className="size-4" />Galerie</button>
            </div>
          </div>
        )}
      </div>
      <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={(e) => add(e.target.files)} />
      <input ref={pick} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" multiple hidden onChange={(e) => add(e.target.files)} />
      {busy > 0 && <p className="mt-3 text-sm text-muted" aria-live="polite">Envoi de {busy} photo{busy > 1 ? "s" : ""}…</p>}
      {msg && <p role="alert" className="mt-3 text-sm text-red-600">{msg}</p>}
      <p className="mt-3 text-xs text-muted">La première photo est la photo principale. JPEG, PNG ou WebP, compressées automatiquement.</p>
    </div>
  );
}

export { IconPlus };
