"use client";
import { useForm } from "./use-form";
import { useState } from "react";
import Link from "next/link";
import { saveProduct } from "@/app/admin/(panel)/actions";
import { Alert } from "./auth-forms";
import { ImageList } from "./image-list";

type P = {
  id?: string; name: string; description: string; price: number | ""; oldPrice: number | null; categoryId: string | null; brand: string; model: string;
  available: boolean; stock: number | null; status: "DRAFT" | "PUBLISHED"; featured: boolean; condition: "SEALED" | "NEW" | "USED";
  images: { id: string; key: string; thumbKey: string; thumbUrl: string }[];
};

export const emptyProduct: P = { name: "", description: "", price: "", oldPrice: null, categoryId: null, brand: "", model: "", available: true, stock: null, status: "PUBLISHED", featured: false, condition: "NEW", images: [] };

export function ProductForm({ product, categories, storageReady }: { product: P; categories: { id: string; name: string }[]; storageReady: boolean }) {
  const [state, action, pending] = useForm(saveProduct);
  const [busy, setBusy] = useState(false);
  return (
    <form onSubmit={action} className="space-y-6">
      {product.id && <input type="hidden" name="id" value={product.id} />}
      {!storageReady && <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">Cloudflare R2 n'est pas configuré : les photos ne peuvent pas être ajoutées.</p>}

      <section className="card space-y-3 p-4 sm:p-6">
        <h2 className="font-bold">Photos</h2>
        <ImageList initial={product.images} onBusy={setBusy} />
      </section>

      <section className="card grid gap-4 p-4 sm:grid-cols-2 sm:p-6">
        <div className="sm:col-span-2"><label className="label" htmlFor="name">Nom du produit</label><input id="name" name="name" required maxLength={120} defaultValue={product.name} className="field" /></div>
        <div><label className="label" htmlFor="price">Prix (FCFA)</label><input id="price" name="price" type="number" inputMode="numeric" min={1} required defaultValue={product.price} className="field" /></div>
        <div><label className="label" htmlFor="oldPrice">Ancien prix <span className="font-normal text-muted">(facultatif)</span></label><input id="oldPrice" name="oldPrice" type="number" inputMode="numeric" min={0} defaultValue={product.oldPrice ?? ""} className="field" /></div>
        <div><label className="label" htmlFor="categoryId">Catégorie</label>
          <select id="categoryId" name="categoryId" defaultValue={product.categoryId ?? ""} className="field"><option value="">Aucune</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div><label className="label" htmlFor="stock">Quantité en stock <span className="font-normal text-muted">(facultatif)</span></label><input id="stock" name="stock" type="number" inputMode="numeric" min={0} defaultValue={product.stock ?? ""} className="field" /></div>
        <div><label className="label" htmlFor="condition">État</label>
          <select id="condition" name="condition" defaultValue={product.condition} className="field"><option value="SEALED">Neuf scellé</option><option value="NEW">Neuf</option><option value="USED">Occasion</option></select></div>
        <div><label className="label" htmlFor="brand">Marque</label><input id="brand" name="brand" maxLength={60} defaultValue={product.brand} className="field" /></div>
        <div><label className="label" htmlFor="model">Modèle</label><input id="model" name="model" maxLength={80} defaultValue={product.model} className="field" /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="description">Description</label><textarea id="description" name="description" rows={5} maxLength={5000} defaultValue={product.description} className="field" /></div>
      </section>

      <section className="card grid gap-4 p-4 sm:grid-cols-2 sm:p-6">
        <div><label className="label" htmlFor="status">Statut</label>
          <select id="status" name="status" defaultValue={product.status} className="field"><option value="PUBLISHED">Publié (visible sur le site)</option><option value="DRAFT">Brouillon (masqué)</option></select></div>
        <div className="grid gap-3 self-end">
          <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="available" defaultChecked={product.available} className="size-5 accent-brand" /><span className="font-medium">Disponible à la vente</span></label>
          <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="featured" defaultChecked={product.featured} className="size-5 accent-brand" /><span className="font-medium">Produit mis en avant</span></label>
        </div>
      </section>

      <Alert state={state} />
      <div className="sticky bottom-3 z-20 flex gap-3 rounded-2xl bg-white/90 p-2 shadow-lg ring-1 ring-line backdrop-blur">
        <Link href="/admin/products" className="btn-ghost">Annuler</Link>
        <button disabled={pending || busy} className="btn-primary flex-1">{busy ? "Envoi des photos…" : pending ? "Publication…" : product.id ? "Enregistrer" : "Publier le produit"}</button>
      </div>
    </form>
  );
}
