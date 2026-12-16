"use server";
import { randomInt } from "node:crypto";
import { db } from "@/lib/db";
import { log } from "@/lib/log";
import { clientIp, hit } from "@/lib/rate-limit";
import { getSettings, isBuyable } from "@/lib/shop";
import { firstError, id, orderSchema } from "@/lib/validation";
import { orderMessage, waLink } from "@/lib/whatsapp";
import { z } from "zod";

export type CartProduct = { id: string; slug: string; name: string; price: number; thumbUrl: string | null; buyable: boolean; stock: number | null };

/** Relit prix, nom et disponibilité depuis PostgreSQL pour l'affichage du panier. */
export async function getCartProducts(ids: string[]): Promise<CartProduct[]> {
  const parsed = z.array(id).max(30).safeParse(ids);
  if (!parsed.success || !parsed.data.length) return [];
  const rows = await db.product.findMany({
    where: { id: { in: parsed.data }, status: "PUBLISHED" },
    include: { images: { orderBy: [{ isPrimary: "desc" }, { position: "asc" }], take: 1 } },
  });
  return rows.map((p) => ({ id: p.id, slug: p.slug, name: p.name, price: p.price, thumbUrl: p.images[0]?.thumbUrl ?? null, buyable: isBuyable(p), stock: p.stock }));
}

const newReference = () => {
  const d = new Date();
  const ymd = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`;
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return `DP-${ymd}-${Array.from({ length: 5 }, () => alphabet[randomInt(alphabet.length)]).join("")}`;
};

export type PlaceOrderResult = { ok: true; reference: string; whatsappUrl: string } | { ok: false; error: string };

export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  const parsed = orderSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
  const data = parsed.data;

  if (!(await hit(`order:${await clientIp()}`, 40, 3600))) return { ok: false, error: "Trop de commandes envoyées. Réessayez dans une heure." };

  const settings = await getSettings();
  if (!settings.whatsapp) return { ok: false, error: "La commande en ligne n'est pas encore disponible. Contactez la boutique directement." };

  // Regroupe les doublons puis recalcule tout depuis la base : aucune donnée de prix ne vient du navigateur.
  const qty = new Map<string, number>();
  for (const i of data.items) qty.set(i.productId, Math.min(99, (qty.get(i.productId) ?? 0) + i.quantity));
  const products = await db.product.findMany({ where: { id: { in: [...qty.keys()] }, status: "PUBLISHED" } });
  if (products.length !== qty.size) return { ok: false, error: "Un article de votre panier n'existe plus. Actualisez la page." };
  for (const p of products) {
    if (!isBuyable(p)) return { ok: false, error: `« ${p.name} » n'est plus disponible.` };
    if (p.stock != null && qty.get(p.id)! > p.stock) return { ok: false, error: `Stock insuffisant pour « ${p.name} » (${p.stock} restant).` };
  }
  const items = products.map((p) => ({ productId: p.id, productName: p.name, unitPrice: p.price, quantity: qty.get(p.id)! }));
  const total = items.reduce((n, i) => n + i.unitPrice * i.quantity, 0);

  for (let attempt = 0; attempt < 5; attempt++) {
    const reference = newReference();
    try {
      await db.order.create({
        data: { reference, customerName: data.customerName, customerPhone: data.customerPhone, address: data.address, note: data.note, total, items: { create: items } },
      });
      const message = orderMessage({ shopName: settings.shopName, reference, customerName: data.customerName, customerPhone: data.customerPhone, address: data.address, note: data.note, total, items });
      log.info("order.created", { reference, total });
      return { ok: true, reference, whatsappUrl: waLink(settings.whatsapp, message) };
    } catch (e) {
      if ((e as { code?: string }).code !== "P2002") { log.error("order.create_failed", e); break; }
    }
  }
  return { ok: false, error: "Impossible d'enregistrer la commande. Réessayez." };
}
