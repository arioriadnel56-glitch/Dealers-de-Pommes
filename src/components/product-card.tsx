import Link from "next/link";
import { CONDITION, fcfa } from "@/lib/format";
import { isBuyable } from "@/lib/product-utils";
import type { CardProduct } from "@/lib/shop";
import { IconImage } from "./icons";

export function ProductCard({ p, index = 0 }: { p: CardProduct; index?: number }) {
  const [img, hover] = p.images;
  const buyable = isBuyable(p);
  const discount = p.oldPrice && p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  return (
    <Link href={`/products/${p.slug}`} style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }} className="group animate-rise">
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-soft transition duration-300 group-hover:-translate-y-1 group-hover:shadow-xl group-active:scale-[0.96] group-active:shadow-md">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img.thumbUrl} alt={p.name} loading="lazy" decoding="async" className={`size-full object-cover transition duration-500 ${hover ? "group-hover:opacity-0" : "group-hover:scale-105"}`} />
        ) : (
          <div className="grid size-full place-items-center bg-gradient-to-br from-soft to-white text-muted/60"><IconImage className="size-10" /></div>
        )}
        {hover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={hover.thumbUrl} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover opacity-0 transition duration-500 group-hover:opacity-100" />
        )}
        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          <span className={`chip ${p.condition === "USED" ? "bg-amber-100 text-amber-900" : "bg-white/95"}`}>{CONDITION[p.condition]}</span>
          {!buyable && <span className="chip bg-red-50 text-red-700">Indisponible</span>}
          {buyable && discount > 0 && <span className="chip bg-brand text-white">-{discount}%</span>}
        </div>
      </div>
      <div className="px-1 pt-3">
        <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug">{p.name}</h3>
        <p className="mt-1.5 flex items-baseline gap-2">
          <span className="font-bold">{fcfa(p.price)}</span>
          {p.oldPrice && p.oldPrice > p.price && <span className="text-sm text-muted line-through">{fcfa(p.oldPrice)}</span>}
        </p>
        <p className="mt-2 text-sm font-semibold text-brand transition group-hover:translate-x-1 group-active:translate-x-1">Voir le produit →</p>
      </div>
    </Link>
  );
}

export function ProductGrid({ products }: { products: CardProduct[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p, i) => <ProductCard key={p.id} p={p} index={i} />)}
    </div>
  );
}
