import { appUrl } from "@/lib/site-url";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BuyBox } from "@/components/buy-box";
import { Gallery } from "@/components/gallery";
import { ProductGrid } from "@/components/product-card";
import { fcfa } from "@/lib/format";
import { CONDITION } from "@/lib/format";
import { findProducts, getProduct, getSettings, isBuyable } from "@/lib/shop";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return { title: "Produit introuvable" };
  return { title: p.name, description: p.description.slice(0, 150) || undefined, openGraph: p.images[0] ? { images: [p.images[0].url] } : undefined };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getProduct((await params).slug);
  if (!p) notFound();
  const [s, similar] = await Promise.all([
    getSettings(),
    p.categoryId ? findProducts({ categoryId: p.categoryId, id: { not: p.id } }, 4) : Promise.resolve([]),
  ]);
  const buyable = isBuyable(p);
  const discount = p.oldPrice && p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  const base = appUrl();
  const info = [["État", CONDITION[p.condition]], ["Marque", p.brand], ["Modèle", p.model], ["Catégorie", p.category?.name]].filter(([, v]) => v) as [string, string][];

  return (
    <div className="container-x pt-6 sm:pt-10">
      <nav className="mb-6 text-sm text-muted">
        <Link href="/products" className="hover:text-ink">Produits</Link>
        {p.category && <> / <Link href={`/categories/${p.category.slug}`} className="hover:text-ink">{p.category.name}</Link></>}
      </nav>
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        <Gallery images={p.images.map((i) => ({ url: i.url, thumbUrl: i.thumbUrl }))} alt={p.name} />
        <div className="animate-rise">
          <p className="flex flex-wrap items-center gap-2 text-sm font-bold uppercase tracking-wide text-brand">
            {p.brand}<span className={`chip normal-case tracking-normal ${p.condition === "USED" ? "bg-amber-100 text-amber-900" : "bg-soft text-ink"}`}>{CONDITION[p.condition]}</span>
          </p>
          <h1 className="mt-1 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{p.name}</h1>
          <p className="mt-4 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-extrabold">{fcfa(p.price)}</span>
            {discount > 0 && <><span className="text-lg text-muted line-through">{fcfa(p.oldPrice!)}</span><span className="chip bg-brand text-white">-{discount}%</span></>}
          </p>
          <p className="mt-3">
            {buyable
              ? <span className="chip bg-emerald-50 text-emerald-700">{p.stock != null && p.stock <= 5 ? `Plus que ${p.stock} en stock` : "Disponible"}</span>
              : <span className="chip bg-red-50 text-red-700">Indisponible</span>}
          </p>
          <BuyBox productId={p.id} name={p.name} price={p.price} buyable={buyable} stock={p.stock} whatsapp={s.whatsapp} shopName={s.shopName} url={`${base}/products/${p.slug}`} />
          {p.description && <div className="mt-10"><h2 className="font-bold">Description</h2><p className="mt-2 whitespace-pre-line leading-relaxed text-ink/75">{p.description}</p></div>}
          {info.length > 0 && (
            <dl className="mt-8 divide-y divide-line rounded-2xl border border-line text-sm">
              {info.map(([k, v]) => <div key={k} className="flex justify-between gap-4 px-4 py-3"><dt className="text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
            </dl>
          )}
          {s.delivery && <div className="mt-6 rounded-2xl bg-brand-soft p-4 text-sm"><p className="font-bold">Livraison</p><p className="mt-1 whitespace-pre-line text-ink/75">{s.delivery}</p></div>}
        </div>
      </div>
      {similar.length > 0 && (
        <section className="mt-20"><h2 className="text-2xl font-extrabold tracking-tight">Produits similaires</h2><div className="mt-6"><ProductGrid products={similar} /></div></section>
      )}
    </div>
  );
}
