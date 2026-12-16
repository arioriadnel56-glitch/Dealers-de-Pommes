/* eslint-disable @next/next/no-img-element */
type Brand = { shopName: string; logoUrl: string | null; logoHasName: boolean; tagline?: string };

/** Logo de la boutique (ou son nom en texte). Le nom accompagne le logo sauf si le logo le contient déjà. */
export function BrandMark({ s, tagline = false, className = "h-9 max-w-[10rem]", onDark = false }: { s: Brand; tagline?: boolean; className?: string; onDark?: boolean }) {
  const showName = !s.logoUrl || !s.logoHasName;
  const logo = s.logoUrl && (
    onDark
      ? <span className="grid shrink-0 place-items-center rounded-xl bg-white p-1.5"><img src={s.logoUrl} alt={s.logoHasName ? s.shopName : ""} className={`${className} w-auto object-contain`} /></span>
      : <img src={s.logoUrl} alt={s.logoHasName ? s.shopName : ""} className={`${className} w-auto shrink-0 object-contain`} />
  );
  return (
    <span className="flex items-center gap-2.5">
      {logo}
      {showName && (
        <span className="leading-tight">
          <span className="block max-w-[10rem] truncate text-[15px] font-extrabold tracking-tight sm:max-w-none">{s.shopName}</span>
          {tagline && s.tagline && <span className={`hidden text-[11px] xl:block ${onDark ? "text-white/60" : "text-muted"}`}>{s.tagline}</span>}
        </span>
      )}
    </span>
  );
}
