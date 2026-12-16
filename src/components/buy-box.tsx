"use client";
import { useState } from "react";
import { AddToCart } from "./cart";
import { IconChat } from "./icons";
import { fcfa } from "@/lib/format";
import { waLink } from "@/lib/whatsapp";

export function BuyBox({ productId, name, price, buyable, stock, whatsapp, shopName, url }: {
  productId: string; name: string; price: number; buyable: boolean; stock: number | null; whatsapp: string; shopName: string; url: string;
}) {
  const max = stock != null ? Math.max(1, Math.min(99, stock)) : 99;
  const [qty, setQty] = useState(1);
  const message = `Bonjour ${shopName}, je souhaite commander :\n• ${qty} × ${name} — ${fcfa(price)} l'unité\nTotal : ${fcfa(price * qty)}\n${url}`;
  return (
    <div className="mt-8 space-y-4">
      {buyable && (
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold">Quantité</span>
          <div className="flex items-center rounded-full border border-line">
            <button type="button" aria-label="Moins" className="grid size-11 place-items-center rounded-full text-lg hover:bg-soft" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
            <span className="w-8 text-center font-bold" aria-live="polite">{qty}</span>
            <button type="button" aria-label="Plus" className="grid size-11 place-items-center rounded-full text-lg hover:bg-soft" onClick={() => setQty((q) => Math.min(max, q + 1))}>+</button>
          </div>
        </div>
      )}
      <div className="flex flex-col gap-3 sm:flex-row">
        {whatsapp ? (
          <a href={buyable ? waLink(whatsapp, message) : undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!buyable}
            className={`btn-primary flex-1 ${buyable ? "" : "pointer-events-none opacity-50"}`}><IconChat className="size-[18px]" />Commander sur WhatsApp</a>
        ) : (
          <p className="flex-1 rounded-xl bg-soft px-4 py-3 text-sm text-ink/70">La commande WhatsApp sera disponible dès que le numéro de la boutique sera renseigné.</p>
        )}
        <AddToCart productId={productId} disabled={!buyable} quantity={qty} className="btn-ghost flex-1" />
      </div>
    </div>
  );
}
