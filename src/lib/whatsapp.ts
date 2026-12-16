import { fcfa } from "./format";

/** wa.me attend uniquement des chiffres, indicatif pays inclus. */
export const waNumber = (raw: string) => raw.replace(/\D/g, "").replace(/^00/, "");

export const waLink = (number: string, message?: string) =>
  `https://wa.me/${waNumber(number)}${message ? `?text=${encodeURIComponent(message)}` : ""}`;

export function orderMessage(o: {
  shopName: string; reference: string; customerName: string; customerPhone: string;
  address?: string; note?: string; total: number;
  items: { productName: string; unitPrice: number; quantity: number }[];
}) {
  return [
    `Bonjour ${o.shopName}, je souhaite commander :`,
    "",
    ...o.items.map((i) => `• ${i.quantity} × ${i.productName} — ${fcfa(i.unitPrice)} l'unité`),
    "",
    `Total : ${fcfa(o.total)}`,
    `Référence : ${o.reference}`,
    `Nom : ${o.customerName}`,
    `Téléphone : ${o.customerPhone}`,
    ...(o.address ? [`Adresse : ${o.address}`] : []),
    ...(o.note ? [`Note : ${o.note}`] : []),
  ].join("\n");
}

/** Numéro sans indicatif pays saisi (10 chiffres ou moins) : on suppose le Bénin (229). */
export const customerWaNumber = (raw: string) => {
  const d = waNumber(raw);
  return d.length <= 10 ? `229${d}` : d;
};
