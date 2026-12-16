import type { Metadata } from "next";
import { CartView } from "@/components/cart-view";
import { getSettings } from "@/lib/shop";

export const metadata: Metadata = { title: "Panier" };

export default async function CartPage() {
  const s = await getSettings();
  return (
    <div className="container-x pt-8 sm:pt-12">
      <h1 className="mb-8 text-3xl font-extrabold tracking-tight sm:text-4xl">Panier</h1>
      <CartView whatsappReady={Boolean(s.whatsapp)} />
    </div>
  );
}
