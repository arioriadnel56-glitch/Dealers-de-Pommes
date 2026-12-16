"use client";
import { useState } from "react";
import { IconImage } from "./icons";

export function Gallery({ images, alt }: { images: { url: string; thumbUrl: string }[]; alt: string }) {
  const [i, setI] = useState(0);
  if (!images.length) return <div className="grid aspect-square place-items-center rounded-3xl bg-soft text-muted"><IconImage className="size-14" /></div>;
  return (
    <div>
      <div className="aspect-square overflow-hidden rounded-3xl bg-soft">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={i} src={images[i]!.url} alt={alt} fetchPriority="high" decoding="async" className="size-full animate-rise object-cover" />
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((im, n) => (
            <button key={im.url} type="button" onClick={() => setI(n)} aria-label={`Photo ${n + 1}`}
              className={`size-16 shrink-0 overflow-hidden rounded-xl bg-soft ring-2 transition sm:size-20 ${n === i ? "ring-brand" : "ring-transparent hover:ring-line"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={im.thumbUrl} alt="" loading="lazy" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
