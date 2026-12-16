import Link from "next/link";
import { ProductGrid } from "./product-card";
import { IconSearch } from "./icons";
import type { CatalogParams } from "@/lib/shop";

type Data = { products: Parameters<typeof ProductGrid>[0]["products"]; total: number; page: number; pages: number };

export function Catalog({ title, basePath, sp, data, categories, showCategoryFilter }: {
  title: string; basePath: string; sp: CatalogParams & { focus?: string }; data: Data;
  categories: { id: string; name: string; slug: string }[]; showCategoryFilter?: boolean;
}) {
  const href = (page: number) => {
    const q = new URLSearchParams();
    for (const k of ["q", "category", "min", "max", "sort", "condition"] as const) if (sp[k]) q.set(k, sp[k]!);
    if (page > 1) q.set("page", String(page));
    const s = q.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  return (
    <div className="container-x pt-8 sm:pt-12">
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-1 text-sm text-muted">{data.total} produit{data.total > 1 ? "s" : ""}</p>

      <div className="mt-6 flex gap-2 overflow-x-auto" role="tablist" aria-label="État">
        {([["", "Tout"], ["new", "Neuf"], ["used", "Occasion"]] as const).map(([v, label]) => {
          const q = new URLSearchParams();
          for (const k of ["q", "category", "min", "max", "sort"] as const) if (sp[k]) q.set(k, sp[k]!);
          if (v) q.set("condition", v);
          const active = (sp.condition ?? "") === v;
          return <Link key={v} href={q.toString() ? `${basePath}?${q}` : basePath} role="tab" aria-selected={active} className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold transition ${active ? "bg-ink text-white" : "bg-soft hover:bg-line"}`}>{label}</Link>;
        })}
      </div>

      <form action={basePath} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1.3fr_1fr_1fr_1.2fr_auto]">
        <label className="relative sm:col-span-2 lg:col-span-1">
          <span className="sr-only">Rechercher</span>
          <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted" />
          <input name="q" type="search" defaultValue={sp.q} autoFocus={sp.focus === "search"} placeholder="Rechercher (nom, marque, modèle)" className="field pl-10" />
        </label>
        {showCategoryFilter ? (
          <select name="category" defaultValue={sp.category ?? ""} aria-label="Catégorie" className="field">
            <option value="">Toutes les catégories</option>
            {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
          </select>
        ) : <div className="hidden lg:block" />}
        <input name="min" type="number" inputMode="numeric" min={0} defaultValue={sp.min} placeholder="Prix min (FCFA)" aria-label="Prix minimum" className="field" />
        <input name="max" type="number" inputMode="numeric" min={0} defaultValue={sp.max} placeholder="Prix max (FCFA)" aria-label="Prix maximum" className="field" />
        <select name="sort" defaultValue={sp.sort ?? ""} aria-label="Tri" className="field">
          <option value="">Nouveautés</option>
          <option value="price-asc">Prix croissant</option>
          <option value="price-desc">Prix décroissant</option>
        </select>
        {sp.condition && <input type="hidden" name="condition" value={sp.condition} />}
        <button className="btn-dark">Filtrer</button>
      </form>

      <div className="mt-10">
        {data.products.length ? <ProductGrid products={data.products} /> : (
          <div className="rounded-3xl bg-soft px-6 py-20 text-center">
            <p className="font-bold">Aucun produit trouvé.</p>
            <Link href={basePath} className="mt-2 inline-block text-sm font-semibold text-brand hover:underline">Réinitialiser les filtres</Link>
          </div>
        )}
      </div>

      {data.pages > 1 && (
        <nav className="mt-12 flex items-center justify-center gap-3" aria-label="Pagination">
          {data.page > 1 && <Link href={href(data.page - 1)} className="btn-ghost">Précédent</Link>}
          <span className="text-sm font-semibold">Page {data.page} / {data.pages}</span>
          {data.page < data.pages && <Link href={href(data.page + 1)} className="btn-ghost">Suivant</Link>}
        </nav>
      )}
    </div>
  );
}
