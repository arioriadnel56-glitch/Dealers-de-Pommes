import Link from "next/link";
import { ConfirmForm, Submit } from "@/components/admin/bits";
import { IconImage } from "@/components/icons";
import { db } from "@/lib/db";
import { fcfa } from "@/lib/format";
import type { Prisma } from "@/generated/prisma/client";
import { deleteProduct, toggleProduct, updatePrice } from "../actions";

export const metadata = { title: "Produits" };

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ q?: string; filter?: string; saved?: string }> }) {
  const sp = await searchParams;
  const where: Prisma.ProductWhereInput = {
    ...(sp.q ? { name: { contains: sp.q.slice(0, 80), mode: "insensitive" } } : {}),
    ...(sp.filter === "draft" ? { status: "DRAFT" } : sp.filter === "available" ? { status: "PUBLISHED", available: true, NOT: { stock: 0 } } : sp.filter === "unavailable" ? { OR: [{ available: false }, { stock: 0 }] } : {}),
  };
  const products = await db.product.findMany({ where, orderBy: { updatedAt: "desc" }, take: 200, include: { category: true, images: { orderBy: [{ isPrimary: "desc" }, { position: "asc" }], take: 1 } } });
  const filters = [["", "Tous"], ["available", "Disponibles"], ["unavailable", "Indisponibles"], ["draft", "Brouillons"]];

  return (
    <div className="animate-rise space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Produits</h1>
        <Link href="/admin/products/new" className="btn-primary hidden sm:inline-flex">Ajouter un produit</Link>
      </div>
      {sp.saved && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">Produit enregistré.</p>}
      <form className="flex gap-2"><input name="q" defaultValue={sp.q} placeholder="Rechercher" className="field" />{sp.filter && <input type="hidden" name="filter" value={sp.filter} />}<button className="btn-dark">OK</button></form>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {filters.map(([v, l]) => <Link key={v} href={v ? `/admin/products?filter=${v}` : "/admin/products"} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${(sp.filter ?? "") === v ? "bg-brand text-white" : "bg-white text-ink/70 ring-1 ring-line"}`}>{l}</Link>)}
      </div>
      {!products.length && <div className="card p-10 text-center text-muted">Aucun produit. Touchez « + » pour ajouter le premier.</div>}
      <ul className="space-y-3">
        {products.map((p) => {
          const live = p.status === "PUBLISHED";
          return (
            <li key={p.id} className="card p-3 sm:p-4">
              <div className="flex gap-3">
                <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-soft text-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.images[0] ? <img src={p.images[0].thumbUrl} alt="" className="size-full object-cover" /> : <IconImage />}
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/products/${p.id}`} className="line-clamp-2 font-semibold hover:text-brand">{p.name}</Link>
                  <p className="text-sm text-muted">{p.category?.name ?? "Sans catégorie"}{p.stock != null && ` · stock ${p.stock}`}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <span className={`chip ${live ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>{live ? "Publié" : "Brouillon"}</span>
                    {(!p.available || p.stock === 0) && <span className="chip bg-red-50 text-red-700">Rupture</span>}
                    {p.featured && <span className="chip bg-brand-soft text-brand">En avant</span>}
                  </div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                <form action={updatePrice} className="flex items-center gap-1.5">
                  <input type="hidden" name="id" value={p.id} />
                  <input name="price" type="number" inputMode="numeric" min={1} defaultValue={p.price} aria-label={`Prix de ${p.name}`} className="field !min-h-10 w-32 !px-3" />
                  <span className="text-xs text-muted">FCFA</span>
                  <Submit className="btn-ghost min-h-10 px-3" pendingText="…">OK</Submit>
                </form>
                <form action={toggleProduct}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="field" value="available" /><Submit className="btn-ghost min-h-10 px-3" pendingText="…">{p.available ? "Mettre en rupture" : "Remettre en vente"}</Submit></form>
                <form action={toggleProduct}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="field" value="publish" /><Submit className="btn-ghost min-h-10 px-3" pendingText="…">{live ? "Dépublier" : "Publier"}</Submit></form>
                <Link href={`/admin/products/${p.id}`} className="btn-dark min-h-10 px-4">Modifier</Link>
                <ConfirmForm action={deleteProduct} hidden={{ id: p.id }} message={`Supprimer « ${p.name} » et ses photos ?`}>Supprimer</ConfirmForm>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
