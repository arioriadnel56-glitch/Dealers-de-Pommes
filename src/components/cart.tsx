"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { IconBag, IconCheck } from "./icons";

type Line = { productId: string; quantity: number };
type Ctx = { lines: Line[]; count: number; add: (id: string, q?: number) => void; set: (id: string, q: number) => void; remove: (id: string) => void; keepOnly: (ids: string[]) => void; clear: () => void; ready: boolean };
const KEY = "dp_cart_v1";
const CartCtx = createContext<Ctx | null>(null);

// Le panier n'est qu'une sélection temporaire du visiteur (id + quantité).
// Prix et noms sont toujours relus depuis PostgreSQL ; la commande est enregistrée côté serveur.
export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<Line[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
      if (Array.isArray(raw)) setLines(raw.filter((l) => typeof l?.productId === "string" && Number.isInteger(l?.quantity)).slice(0, 30));
    } catch {}
    setReady(true);
  }, []);

  // Mises à jour fonctionnelles : des clics rapides ne s'écrasent jamais.
  const update = useCallback((fn: (l: Line[]) => Line[]) => {
    setLines((prev) => {
      const next = fn(prev);
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const value = useMemo<Ctx>(() => ({
    lines, ready,
    count: lines.reduce((n, l) => n + l.quantity, 0),
    add: (id, q = 1) => update((ls) => ls.some((l) => l.productId === id)
      ? ls.map((l) => (l.productId === id ? { ...l, quantity: Math.min(99, l.quantity + q) } : l))
      : [...ls, { productId: id, quantity: Math.min(99, q) }]),
    set: (id, q) => update((ls) => ls.map((l) => (l.productId === id ? { ...l, quantity: Math.max(1, Math.min(99, q)) } : l))),
    remove: (id) => update((ls) => ls.filter((l) => l.productId !== id)),
    keepOnly: (ids) => update((ls) => (ls.every((l) => ids.includes(l.productId)) ? ls : ls.filter((l) => ids.includes(l.productId)))),
    clear: () => update(() => []),
  }), [lines, ready, update]);

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export const useCart = () => {
  const c = useContext(CartCtx);
  if (!c) throw new Error("CartProvider manquant");
  return c;
};

export function CartLink() {
  const { count, ready } = useCart();
  return (
    <Link href="/cart" aria-label={`Panier, ${count} article(s)`} className="relative grid size-11 place-items-center rounded-full transition hover:bg-soft">
      <IconBag />
      {ready && count > 0 && (
        <span key={count} className="absolute right-0.5 top-0.5 grid min-w-5 animate-rise place-items-center rounded-full bg-brand px-1 text-[11px] font-bold leading-5 text-white">{count}</span>
      )}
    </Link>
  );
}

export function AddToCart({ productId, disabled, className = "btn-dark", quantity = 1, label = "Ajouter au panier" }: { productId: string; disabled?: boolean; className?: string; quantity?: number; label?: string }) {
  const { add } = useCart();
  const [done, setDone] = useState(false);
  useEffect(() => { if (done) { const t = setTimeout(() => setDone(false), 1800); return () => clearTimeout(t); } }, [done]);
  return (
    <button type="button" disabled={disabled} className={className} onClick={() => { add(productId, quantity); setDone(true); }}>
      {done ? <><IconCheck /> Ajouté</> : label}
    </button>
  );
}
