"use client";

import { useEffect, useState } from "react";

/** Phrases d'accroche en grand, qui changent doucement toutes les 4 secondes. */
export function FooterPhrases({ phrases }: { phrases: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (phrases.length < 2) return;
    const t = setInterval(() => setI((n) => (n + 1) % phrases.length), 4000);
    return () => clearInterval(t);
  }, [phrases.length]);
  return (
    <div className="grid min-h-[5.5rem] place-items-center text-center sm:min-h-[6.5rem]" aria-live="off">
      <p key={i} className="animate-phrase max-w-3xl text-balance text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">{phrases[i]}</p>
    </div>
  );
}
