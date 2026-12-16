import Link from "next/link";
import { after } from "next/server";
import { db } from "@/lib/db";
import { dateFr, fcfa, ORDER_STATUS } from "@/lib/format";
import { cleanupOrphans, cloudinaryConfigured } from "@/lib/cloudinary";
import { getSettingsFresh } from "@/lib/shop";

export const metadata = { title: "Tableau de bord" };

export default async function Dashboard() {
  after(() => cleanupOrphans().catch(() => {}));
  const [total, available, unavailable, categories, orders, pendingOrders, recent, activity, s] = await Promise.all([
    db.product.count(),
    db.product.count({ where: { status: "PUBLISHED", available: true, NOT: { stock: 0 } } }),
    db.product.count({ where: { OR: [{ available: false }, { stock: 0 }] } }),
    db.category.count(),
    db.order.count(),
    db.order.count({ where: { status: "PENDING" } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
    db.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 10 }),
    getSettingsFresh(),
  ]);
  const stats = [
    ["Produits", total, "/admin/products"], ["Disponibles", available, "/admin/products?filter=available"], ["Indisponibles", unavailable, "/admin/products?filter=unavailable"],
    ["Catégories", categories, "/admin/categories"], ["Commandes", orders, "/admin/orders"],
  ] as const;
  const todo = [
    !cloudinaryConfigured() && "Le stockage d'images Cloudinary n'est pas configuré : l'ajout de photos est désactivé.",
    !s.logoUrl && "Aucun logo : ajoutez celui de la boutique dans Paramètres pour qu'il apparaisse sur le site.",
    !s.whatsapp && "Le numéro WhatsApp n'est pas renseigné : les clients ne peuvent pas commander. → Paramètres",
  ].filter(Boolean) as string[];

  return (
    <div className="animate-rise space-y-8">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Tableau de bord</h1>
      {todo.map((t) => <p key={t} className="rounded-2xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">{t}</p>)}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {stats.map(([label, n, href]) => (
          <Link key={label} href={href} className="card p-4 transition hover:border-brand">
            <p className="text-3xl font-extrabold">{n}</p><p className="mt-1 text-sm text-muted">{label}</p>
          </Link>
        ))}
      </div>
      {pendingOrders > 0 && <Link href="/admin/orders?status=PENDING" className="block rounded-2xl bg-brand-soft px-4 py-3 text-sm font-semibold text-brand">{pendingOrders} commande{pendingOrders > 1 ? "s" : ""} en attente →</Link>}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-bold">Dernières commandes</h2>
          {recent.length ? <ul className="mt-3 divide-y divide-line">{recent.map((o) => (
            <li key={o.id} className="flex items-center justify-between gap-3 py-3 text-sm">
              <div><p className="font-mono font-semibold">{o.reference}</p><p className="text-muted">{o.customerName} · {dateFr(o.createdAt)}</p></div>
              <div className="text-right"><p className="font-bold">{fcfa(o.total)}</p><span className="chip">{ORDER_STATUS[o.status]}</span></div>
            </li>))}</ul> : <p className="mt-3 text-sm text-muted">Aucune commande pour le moment.</p>}
        </section>
        <section className="card p-5">
          <h2 className="font-bold">Dernières activités</h2>
          {activity.length ? <ul className="mt-3 divide-y divide-line">{activity.map((a) => (
            <li key={a.id} className="py-3 text-sm"><p>{a.message}</p><p className="text-muted">{a.actor} · {dateFr(a.createdAt)}</p></li>))}</ul> : <p className="mt-3 text-sm text-muted">Aucune activité.</p>}
        </section>
      </div>
    </div>
  );
}
