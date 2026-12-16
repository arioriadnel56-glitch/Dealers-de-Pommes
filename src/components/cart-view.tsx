"use client";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { getCartProducts, placeOrder, type CartProduct } from "@/app/(shop)/cart/actions";
import { useCart } from "./cart";
import { IconChat, IconCheck, IconImage, IconTrash } from "./icons";
import { fcfa } from "@/lib/format";

export function CartView({ whatsappReady }: { whatsappReady: boolean }) {
  const { lines, ready, set, remove, keepOnly, clear } = useCart();
  const [products, setProducts] = useState<CartProduct[] | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ reference: string; url: string } | null>(null);
  const [pending, start] = useTransition();
  const key = lines.map((l) => l.productId).sort().join(",");

  useEffect(() => {
    if (!ready) return;
    if (!key) { setProducts([]); return; }
    getCartProducts(key.split(",")).then((list) => { setProducts(list); keepOnly(list.map((p) => p.id)); }).catch(() => setError("Impossible de charger le panier."));
  }, [ready, key]);

  if (done) {
    return (
      <div className="mx-auto max-w-lg animate-rise rounded-3xl bg-brand-soft p-8 text-center">
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-brand text-white"><IconCheck className="size-7" /></div>
        <h1 className="mt-5 text-2xl font-extrabold">Commande enregistrée</h1>
        <p className="mt-2 text-ink/70">Référence <b className="font-mono">{done.reference}</b>. Envoyez-nous le message WhatsApp pour que la boutique confirme votre commande.</p>
        <a href={done.url} target="_blank" rel="noopener noreferrer" className="btn-primary mt-6 w-full"><IconChat className="size-[18px]" />Ouvrir WhatsApp</a>
        <Link href="/products" className="mt-3 block text-sm font-semibold text-brand hover:underline">Continuer mes achats</Link>
      </div>
    );
  }

  if (!ready || products === null) return <p className="py-20 text-center text-muted">Chargement…</p>;
  const rows = lines.flatMap((l) => { const p = products.find((x) => x.id === l.productId); return p ? [{ ...l, p }] : []; });
  if (!rows.length) {
    return (
      <div className="rounded-3xl bg-soft px-6 py-20 text-center">
        <p className="font-bold">Votre panier est vide.</p>
        <Link href="/products" className="btn-dark mt-5">Voir les produits</Link>
      </div>
    );
  }
  const total = rows.reduce((n, r) => n + r.p.price * r.quantity, 0);
  const blocked = rows.some((r) => !r.p.buyable);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const f = new FormData(e.currentTarget);
    start(async () => {
      const res = await placeOrder({
        customerName: f.get("name"), customerPhone: f.get("phone"), address: f.get("address"), note: f.get("note"),
        items: rows.map((r) => ({ productId: r.productId, quantity: r.quantity })),
      });
      if (!res.ok) return setError(res.error);
      clear();
      setDone({ reference: res.reference, url: res.whatsappUrl });
      window.open(res.whatsappUrl, "_blank", "noopener");
    });
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
      <ul className="divide-y divide-line">
        {rows.map(({ p, quantity }) => (
          <li key={p.id} className="flex gap-4 py-5">
            <Link href={`/products/${p.slug}`} className="size-24 shrink-0 overflow-hidden rounded-2xl bg-soft">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.thumbUrl ? <img src={p.thumbUrl} alt="" className="size-full object-cover" /> : <span className="grid size-full place-items-center text-muted"><IconImage /></span>}
            </Link>
            <div className="min-w-0 flex-1">
              <Link href={`/products/${p.slug}`} className="line-clamp-2 font-semibold hover:text-brand">{p.name}</Link>
              <p className="mt-1 text-sm text-muted">{fcfa(p.price)}</p>
              {!p.buyable && <p className="mt-1 text-sm font-semibold text-red-600">Indisponible — retirez-le pour commander.</p>}
              <div className="mt-3 flex items-center gap-3">
                <div className="flex items-center rounded-full border border-line">
                  <button type="button" aria-label="Moins" className="grid size-10 place-items-center rounded-full hover:bg-soft" onClick={() => set(p.id, quantity - 1)}>−</button>
                  <span className="w-7 text-center text-sm font-bold">{quantity}</span>
                  <button type="button" aria-label="Plus" className="grid size-10 place-items-center rounded-full hover:bg-soft" onClick={() => set(p.id, p.stock != null ? Math.min(p.stock, quantity + 1) : quantity + 1)}>+</button>
                </div>
                <button type="button" aria-label="Retirer" onClick={() => remove(p.id)} className="grid size-10 place-items-center rounded-full text-muted hover:bg-red-50 hover:text-red-600"><IconTrash className="size-[18px]" /></button>
              </div>
            </div>
            <p className="font-bold">{fcfa(p.price * quantity)}</p>
          </li>
        ))}
      </ul>
      <form onSubmit={submit} className="card h-fit space-y-4 p-5 sm:p-6">
        <p className="flex items-baseline justify-between text-lg"><span className="font-bold">Total</span><span className="text-2xl font-extrabold">{fcfa(total)}</span></p>
        <div><label className="label" htmlFor="name">Nom</label><input id="name" name="name" required maxLength={80} autoComplete="name" className="field" /></div>
        <div><label className="label" htmlFor="phone">Téléphone</label><input id="phone" name="phone" type="tel" required maxLength={30} autoComplete="tel" className="field" /></div>
        <div><label className="label" htmlFor="address">Adresse de livraison <span className="font-normal text-muted">(facultatif)</span></label><input id="address" name="address" maxLength={200} className="field" /></div>
        <div><label className="label" htmlFor="note">Note <span className="font-normal text-muted">(facultatif)</span></label><textarea id="note" name="note" rows={2} maxLength={500} className="field" /></div>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        {!whatsappReady && <p className="rounded-xl bg-soft px-3 py-2 text-sm">La commande en ligne n'est pas encore activée par la boutique.</p>}
        <button disabled={pending || blocked || !whatsappReady} className="btn-primary w-full"><IconChat className="size-[18px]" />{pending ? "Envoi…" : "Commander sur WhatsApp"}</button>
        <p className="text-center text-xs text-muted">Paiement à convenir avec la boutique sur WhatsApp.</p>
      </form>
    </div>
  );
}
