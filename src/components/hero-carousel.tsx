"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { IconArrow, IconChat } from "./icons";

export type Slide = { id: string; title: string; subtitle: string; link: string; imageUrl: string | null; wa: string | null };

const tones = ["bg-brand-soft text-ink", "bg-ink text-white", "bg-soft text-ink"];

export function HeroCarousel({ slides }: { slides: Slide[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const paused = useRef(false);
  const many = slides.length > 1;

  const go = useCallback((i: number) => {
    const el = ref.current;
    if (!el) return;
    const n = (i + slides.length) % slides.length;
    el.scrollTo({ left: n * el.clientWidth, behavior: "smooth" });
  }, [slides.length]);

  // Défilement automatique (désactivé si l'utilisateur préfère moins d'animations)
  useEffect(() => {
    if (!many || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => { if (!paused.current && !document.hidden) go(index + 1); }, 5500);
    return () => clearInterval(t);
  }, [many, go, index]);

  return (
    <div
      className="group relative"
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
      onTouchStart={() => (paused.current = true)}
      onTouchEnd={() => setTimeout(() => (paused.current = false), 4000)}
      role="region"
      aria-roledescription="carrousel"
      aria-label="Nos offres"
    >
      <div
        ref={ref}
        onScroll={(e) => { const el = e.currentTarget; setIndex(Math.round(el.scrollLeft / el.clientWidth)); }}
        className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth rounded-3xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((p, i) => (
          <div key={p.id} className={`relative isolate aspect-[4/3] w-full shrink-0 snap-center overflow-hidden sm:aspect-[12/5] ${p.imageUrl ? "bg-ink text-white" : tones[i % 3]}`} aria-hidden={i !== index}>
            {p.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.imageUrl} alt="" fetchPriority={i === 0 ? "high" : "auto"} loading={i === 0 ? "eager" : "lazy"} className="absolute inset-0 -z-10 size-full object-cover" />
            ) : (
              <div aria-hidden className="absolute -right-12 -top-12 -z-10 size-72 rounded-full bg-brand/20 blur-3xl" />
            )}
            {p.imageUrl && <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/65 via-black/25 to-transparent" />}
            <div className="flex h-full flex-col justify-end px-6 pb-12 pt-6 sm:justify-center sm:px-20 sm:pb-6">
              <h2 className="max-w-xl text-3xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">{p.title}</h2>
              {p.subtitle && <p className={`mt-3 max-w-md text-sm sm:text-base ${p.imageUrl || tones[i % 3]!.includes("white") ? "text-white/85" : "text-ink/65"}`}>{p.subtitle}</p>}
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href={p.link || "/products"} tabIndex={i === index ? 0 : -1} className={p.imageUrl ? "btn bg-white text-ink hover:bg-brand hover:text-white" : "btn-primary"}>Acheter <IconArrow className="size-4" /></Link>
                {p.wa && <a href={p.wa} tabIndex={i === index ? 0 : -1} target="_blank" rel="noopener noreferrer" className={`btn ${p.imageUrl ? "border border-white/40 text-white hover:bg-white/10" : "btn-ghost"}`}><IconChat className="size-[18px]" />WhatsApp</a>}
              </div>
            </div>
          </div>
        ))}
      </div>

      {many && (
        <>
          <button type="button" onClick={() => go(index - 1)} aria-label="Offre précédente" className="absolute left-3 top-1/2 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow-lg transition hover:bg-white sm:grid">
            <IconArrow className="size-5 rotate-180" />
          </button>
          <button type="button" onClick={() => go(index + 1)} aria-label="Offre suivante" className="absolute right-3 top-1/2 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow-lg transition hover:bg-white sm:grid">
            <IconArrow className="size-5" />
          </button>
          <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2">
            {slides.map((p, i) => (
              <button key={p.id} type="button" onClick={() => go(i)} aria-label={`Offre ${i + 1}`} aria-current={i === index} className="grid h-6 place-items-center px-0.5">
                <span className={`block h-2 rounded-full transition-all ${i === index ? "w-7 bg-white shadow" : "w-2 bg-white/60"}`} />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
