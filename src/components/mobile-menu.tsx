"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { IconMenu } from "./icons";

/** Menu mobile qui se referme après chaque navigation. */
export function MobileMenu({ categories }: { categories: { id: string; name: string; slug: string }[] }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const path = usePathname();
  useEffect(() => { if (ref.current) ref.current.open = false; }, [path]);
  const item = "block rounded-xl px-3 py-3 hover:bg-soft";
  return (
    <details ref={ref} className="relative lg:hidden">
      <summary className="grid size-11 cursor-pointer list-none place-items-center rounded-full hover:bg-soft" aria-label="Menu"><IconMenu /></summary>
      <nav onClick={(e) => { if ((e.target as HTMLElement).closest("a") && ref.current) ref.current.open = false; }} className="absolute left-0 top-12 z-50 max-h-[70dvh] w-72 animate-rise overflow-y-auto rounded-2xl border border-line bg-white p-2 shadow-xl">
        <Link href="/products" className={`${item} font-bold`}>Tout voir</Link>
        {categories.map((c) => <Link key={c.id} href={`/categories/${c.slug}`} className={item}>{c.name}</Link>)}
        <Link href="/products?condition=used" className={item}>Occasions</Link>
        <Link href="/contact" className={item}>Contact et boutique</Link>
      </nav>
    </details>
  );
}
