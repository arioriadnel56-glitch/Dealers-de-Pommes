import { ConfirmForm } from "@/components/admin/bits";
import { PromotionForm } from "@/components/admin/simple-forms";
import { db } from "@/lib/db";
import { deletePromotion } from "../actions";

export const metadata = { title: "Promotions" };

// datetime-local attend l'heure locale du Bénin (UTC+1, sans heure d'été).
const local = (d: Date | null) => (d ? new Date(d.getTime() + 3600_000).toISOString().slice(0, 16) : "");

export default async function Promotions() {
  const promos = await db.promotion.findMany({ orderBy: [{ position: "asc" }, { createdAt: "desc" }] });
  return (
    <div className="animate-rise space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Promotions</h1>
      <p className="text-sm text-muted">Les promotions actives (jusqu'à 6, selon l'ordre et les dates) défilent dans la grande bannière de l'accueil : ajoutez des visuels paysage pour faire votre publicité.</p>
      <details className="card p-4 sm:p-6"><summary className="cursor-pointer font-bold">+ Nouvelle promotion</summary><div className="mt-4"><PromotionForm /></div></details>
      <ul className="space-y-3">
        {promos.map((p) => (
          <li key={p.id} className="card p-4">
            <div className="flex items-center justify-between gap-3"><div><p className="font-semibold">{p.title}</p><p className="text-sm text-muted">{p.subtitle}</p></div><span className={`chip ${p.active ? "bg-emerald-50 text-emerald-700" : ""}`}>{p.active ? "Active" : "Inactive"}</span></div>
            <details className="mt-3 border-t border-line pt-3"><summary className="cursor-pointer text-sm font-semibold text-brand">Modifier</summary>
              <div className="mt-4 space-y-4"><PromotionForm promo={{ ...p, startsAt: local(p.startsAt), endsAt: local(p.endsAt) }} /><ConfirmForm action={deletePromotion} hidden={{ id: p.id }} message="Supprimer cette promotion ?">Supprimer</ConfirmForm></div></details>
          </li>
        ))}
      </ul>
    </div>
  );
}
