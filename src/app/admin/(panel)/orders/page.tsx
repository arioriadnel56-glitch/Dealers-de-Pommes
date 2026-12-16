import { Submit } from "@/components/admin/bits";
import { db } from "@/lib/db";
import { dateFr, fcfa, ORDER_STATUS } from "@/lib/format";
import { customerWaNumber, waLink } from "@/lib/whatsapp";
import type { OrderStatus } from "@/generated/prisma/client";
import Link from "next/link";
import { updateOrderStatus } from "../actions";

export const metadata = { title: "Commandes" };
const statuses = Object.keys(ORDER_STATUS) as OrderStatus[];

export default async function Orders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const status = statuses.find((s) => s === sp.status);
  const orders = await db.order.findMany({ where: status ? { status } : {}, orderBy: { createdAt: "desc" }, take: 100, include: { items: true } });
  return (
    <div className="animate-rise space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Commandes</h1>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <Link href="/admin/orders" className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${!status ? "bg-brand text-white" : "bg-white ring-1 ring-line"}`}>Toutes</Link>
        {statuses.map((s) => <Link key={s} href={`/admin/orders?status=${s}`} className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${status === s ? "bg-brand text-white" : "bg-white ring-1 ring-line"}`}>{ORDER_STATUS[s]}</Link>)}
      </div>
      {!orders.length && <div className="card p-10 text-center text-muted">Aucune commande.</div>}
      <ul className="space-y-3">
        {orders.map((o) => (
          <li key={o.id} className="card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div><p className="font-mono text-sm font-bold">{o.reference}</p><p className="text-sm text-muted">{dateFr(o.createdAt)}</p></div>
              <p className="text-lg font-extrabold">{fcfa(o.total)}</p>
            </div>
            <p className="mt-3 font-semibold">{o.customerName} · <a className="text-brand hover:underline" href={`tel:${o.customerPhone.replace(/[^\d+]/g, "")}`}>{o.customerPhone}</a></p>
            {o.address && <p className="text-sm text-ink/70">{o.address}</p>}
            {o.note && <p className="text-sm italic text-ink/70">« {o.note} »</p>}
            <ul className="mt-3 space-y-1 rounded-xl bg-soft p-3 text-sm">
              {o.items.map((i) => <li key={i.id} className="flex justify-between gap-3"><span>{i.quantity} × {i.productName}</span><span className="shrink-0 text-ink/70">{fcfa(i.unitPrice * i.quantity)}</span></li>)}
            </ul>
            <form action={updateOrderStatus} className="mt-4 flex flex-wrap items-center gap-2">
              <input type="hidden" name="id" value={o.id} />
              <select name="status" defaultValue={o.status} aria-label="Statut" className="field !min-h-10 w-auto"><>{statuses.map((s) => <option key={s} value={s}>{ORDER_STATUS[s]}</option>)}</></select>
              <Submit className="btn-dark min-h-10 px-4" pendingText="…">Mettre à jour</Submit>
              <a className="btn-ghost min-h-10 px-4" target="_blank" rel="noopener noreferrer" href={waLink(customerWaNumber(o.customerPhone), `Bonjour ${o.customerName}, au sujet de votre commande ${o.reference}.`)}>WhatsApp client</a>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
