import Link from "next/link";
import { AdminNav, NewProductFab } from "@/components/admin/bits";
import { BrandMark } from "@/components/brand-mark";
import { requireAdmin } from "@/lib/auth";
import { getSettingsFresh } from "@/lib/shop";
import { logout } from "../auth-actions";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const settings = await getSettingsFresh();
  return (
    <div className="mx-auto max-w-7xl px-4 pb-28 pt-4 sm:px-6 lg:grid lg:grid-cols-[14rem_1fr] lg:gap-10 lg:pt-8">
      <aside className="mb-5 lg:sticky lg:top-8 lg:mb-0 lg:h-fit">
        <div className="mb-4 flex items-center justify-between lg:block">
          <div><BrandMark s={settings} className="h-8 max-w-[9rem]" /><p className="mt-0.5 text-xs text-muted">Administration · {user.name}</p></div>
          <div className="flex gap-2 lg:mt-3">
            <Link href="/" target="_blank" className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold hover:border-ink">Voir le site</Link>
            <form action={logout}><button className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold hover:border-ink">Quitter</button></form>
          </div>
        </div>
        <AdminNav />
      </aside>
      <main className="min-w-0">{children}</main>
      <NewProductFab />
    </div>
  );
}
