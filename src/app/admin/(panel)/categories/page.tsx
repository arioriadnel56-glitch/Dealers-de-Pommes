import { ConfirmForm, Submit } from "@/components/admin/bits";
import { CategoryForm } from "@/components/admin/simple-forms";
import { db } from "@/lib/db";
import { deleteCategory, moveCategory } from "../actions";

export const metadata = { title: "Catégories" };

export default async function Categories() {
  const cats = await db.category.findMany({ orderBy: [{ position: "asc" }, { name: "asc" }], include: { _count: { select: { products: true } } } });
  return (
    <div className="animate-rise space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Catégories</h1>
      <details className="card p-4 sm:p-6"><summary className="cursor-pointer font-bold">+ Nouvelle catégorie</summary><div className="mt-4"><CategoryForm /></div></details>
      <ul className="space-y-3">
        {cats.map((c, i) => (
          <li key={c.id} className="card p-4">
            <div className="flex items-center gap-3">
              <div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-brand-soft font-bold text-brand">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {c.imageUrl ? <img src={c.imageUrl} alt="" className="size-full object-cover" /> : c.name[0]}
              </div>
              <div className="min-w-0 flex-1"><p className="truncate font-semibold">{c.name}</p><p className="text-sm text-muted">{c._count.products} produit{c._count.products > 1 ? "s" : ""}</p></div>
              <div className="flex gap-1.5">
                {(["up", "down"] as const).map((dir) => (
                  <form key={dir} action={moveCategory}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="dir" value={dir} />
                    <Submit className="btn-ghost size-10 !min-h-10 !px-0" pendingText="…" disabled={(dir === "up" && i === 0) || (dir === "down" && i === cats.length - 1)}>{dir === "up" ? "↑" : "↓"}</Submit></form>
                ))}
              </div>
            </div>
            <details className="mt-3 border-t border-line pt-3">
              <summary className="cursor-pointer text-sm font-semibold text-brand">Modifier</summary>
              <div className="mt-4 space-y-4"><CategoryForm category={{ id: c.id, name: c.name, position: c.position, imageUrl: c.imageUrl }} />
                <ConfirmForm action={deleteCategory} hidden={{ id: c.id }} message={`Supprimer « ${c.name} » ? Ses produits seront conservés sans catégorie.`}>Supprimer la catégorie</ConfirmForm></div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
