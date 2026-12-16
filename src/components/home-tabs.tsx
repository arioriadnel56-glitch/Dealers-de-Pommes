"use client";
import { useState } from "react";
import type { CardProduct } from "@/lib/shop";
import { ProductGrid } from "./product-card";

/** Onglets Tout / Neuf / Occasion : bascule instantanée, sans rechargement. */
export function HomeTabs({ all, neuf, used }: { all: CardProduct[]; neuf: CardProduct[]; used: CardProduct[] }) {
  const tabs = [["Tout", all], ["Neuf", neuf], ["Occasion", used]] as const;
  const [i, setI] = useState(0);
  return (
    <div>
      <div className="flex gap-2 overflow-x-auto" role="tablist">
        {tabs.map(([label, list], n) => (
          <button key={label} role="tab" aria-selected={n === i} disabled={!list.length} onClick={() => setI(n)}
            className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold transition active:scale-95 disabled:opacity-40 ${n === i ? "bg-ink text-white" : "bg-soft text-ink hover:bg-line"}`}>{label}</button>
        ))}
      </div>
      <div className="mt-6" key={i}>{tabs[i]![1].length ? <ProductGrid products={tabs[i]![1].slice(0, 8)} /> : <p className="py-10 text-center text-muted">Aucun produit dans cette sélection.</p>}</div>
    </div>
  );
}
