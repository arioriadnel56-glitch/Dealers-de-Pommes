"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useFormStatus } from "react-dom";

const items = [
  ["/admin", "Tableau de bord"], ["/admin/products", "Produits"], ["/admin/orders", "Commandes"],
  ["/admin/categories", "Catégories"], ["/admin/promotions", "Promotions"], ["/admin/settings", "Paramètres"],
] as const;

export function AdminNav() {
  const path = usePathname();
  return (
    <nav className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:px-0 lg:flex-col lg:gap-1" aria-label="Administration">
      {items.map(([href, label]) => {
        const active = href === "/admin" ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}
            className={`shrink-0 rounded-full px-4 py-2.5 text-sm font-semibold transition lg:rounded-xl ${active ? "bg-ink text-white" : "text-ink/70 hover:bg-soft"}`}>{label}</Link>
        );
      })}
    </nav>
  );
}

export function Submit({ children, className = "btn-primary", pendingText = "Enregistrement…", disabled }: { children: React.ReactNode; className?: string; pendingText?: string; disabled?: boolean }) {
  const { pending } = useFormStatus();
  return <button disabled={pending || disabled} className={className}>{pending ? pendingText : children}</button>;
}

export function ConfirmForm({ action, message, children, className = "btn-danger min-h-10 px-4", hidden }: { action: (fd: FormData) => void | Promise<void>; message: string; children: React.ReactNode; className?: string; hidden: Record<string, string> }) {
  return (
    <form action={action} onSubmit={(e) => { if (!confirm(message)) e.preventDefault(); }}>
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <Submit className={className} pendingText="…">{children}</Submit>
    </form>
  );
}

export function NewProductFab() {
  const path = usePathname();
  if (path !== "/admin" && path !== "/admin/products") return null; // ailleurs il gênerait la saisie
  return (
    <Link href="/admin/products/new" aria-label="Ajouter un produit" className="btn-primary fixed bottom-5 right-4 z-30 size-14 !min-h-14 rounded-full p-0 shadow-xl sm:bottom-8 sm:right-8 sm:w-auto sm:px-6">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg><span className="hidden sm:inline">Nouveau produit</span>
    </Link>
  );
}
