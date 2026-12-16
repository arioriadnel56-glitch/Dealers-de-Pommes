import Link from "next/link";
import { HeroCarousel, type Slide } from "@/components/hero-carousel";
import { HomeTabs } from "@/components/home-tabs";
import { ProductGrid } from "@/components/product-card";
import { IconArrow, IconBox, IconChat, IconCheck, IconPin } from "@/components/icons";
import { fcfa } from "@/lib/format";
import { getCategories, getHomeData, getSettings, parseAdvantages } from "@/lib/shop";
import { waLink } from "@/lib/whatsapp";

const advIcons = [IconChat, IconPin, IconBox, IconCheck];
const faqItems = (raw: string) => raw.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 12).map((l) => { const [q, ...r] = l.split("|"); return { q: q!.trim(), a: r.join("|").trim() }; }).filter((x) => x.q && x.a);

export default async function Home() {
  const [s, categories, home] = await Promise.all([getSettings(), getCategories(), getHomeData()]);
  const { promos, featured, latest, latestNew, latestUsed, newStats, usedStats } = home;
  const advantages = parseAdvantages(s.advantages);
  const universes = categories.filter((c) => c._count.products > 0);
  const picks = featured.length ? featured : latest.slice(0, 4);
  const faq = faqItems(s.faq);
  const hasProducts = latest.length > 0;
  const slides: Slide[] = promos.map((p) => ({ id: p.id, title: p.title, subtitle: p.subtitle, link: p.link, imageUrl: p.imageUrl, wa: s.whatsapp ? waLink(s.whatsapp, `Bonjour, je suis intéressé par : ${p.title}`) : null }));

  return (
    <>
      {/* Bannières */}
      <section className="container-x pt-5 sm:pt-8">
        {slides.length ? (
          <div className="animate-rise">
            <HeroCarousel slides={slides} />
          </div>
        ) : (
          <div className="animate-rise overflow-hidden rounded-3xl bg-gradient-to-br from-brand-soft to-white px-6 py-14 sm:px-12 sm:py-24">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">{s.address}</p>
            <h1 className="mt-3 max-w-2xl text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">{s.tagline}</h1>
            <p className="mt-4 max-w-xl text-base text-ink/70 sm:text-lg">{s.description || "iPhone, iPad, MacBook, AirPods et accessoires Apple."}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/products" className="btn-primary">Voir les produits <IconArrow className="size-4" /></Link>
              {s.whatsapp && <a href={waLink(s.whatsapp, `Bonjour ${s.shopName}, j'aimerais un conseil.`)} target="_blank" rel="noopener noreferrer" className="btn-ghost"><IconChat className="size-[18px]" />Conseil sur WhatsApp</a>}
            </div>
          </div>
        )}
      </section>

      {/* Réassurance (modifiable dans Paramètres) : une seule ligne qui défile sur mobile, grille sur ordinateur */}
      <section className="container-x mt-4 sm:mt-6">
        <ul className="hidden grid-cols-4 gap-x-4 gap-y-5 rounded-3xl border border-line px-5 py-5 lg:grid">
          {advantages.map((a, i) => {
            const Icon = advIcons[i % advIcons.length]!;
            return (
              <li key={a.title} className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><Icon className="size-5" /></span>
                <span className="text-sm leading-snug"><b className="block">{a.title}</b>{a.text && <span className="text-ink/60">{a.text}</span>}</span>
              </li>
            );
          })}
        </ul>
        <div className="marquee lg:hidden" aria-label="Nos atouts">
          <div className="marquee-track">
            {[0, 1].map((copy) => (
              <ul key={copy} className="flex shrink-0 items-center gap-3 pr-3" aria-hidden={copy === 1}>
                {advantages.map((a, i) => {
                  const Icon = advIcons[i % advIcons.length]!;
                  return (
                    <li key={a.title} className="flex shrink-0 items-center gap-2 rounded-full border border-line bg-white py-1.5 pl-1.5 pr-4 text-sm font-semibold">
                      <span className="grid size-7 place-items-center rounded-full bg-brand-soft text-brand"><Icon className="size-4" /></span>
                      {a.title}
                    </li>
                  );
                })}
              </ul>
            ))}
          </div>
        </div>
      </section>

      {/* Univers */}
      {universes.length > 0 && (
        <section className="container-x mt-20">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Choisissez votre univers.</h2>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:[grid-template-columns:repeat(auto-fit,minmax(10rem,1fr))]">
            {universes.map((c) => (
              <Link key={c.id} href={`/categories/${c.slug}`} className="group relative overflow-hidden rounded-3xl bg-soft p-5 transition duration-300 hover:-translate-y-1 hover:bg-brand-soft hover:shadow-lg active:scale-[0.97] active:bg-brand-soft">
                <div className="mb-4 grid aspect-[4/3] place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-white to-brand-soft">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {c.imageUrl ? <img src={c.imageUrl} alt="" loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-105" /> : <span className="text-6xl font-extrabold text-brand/25">{c.name[0]}</span>}
                </div>
                <p className="font-bold">{c.name}</p>
                {c.minPrice != null && <p className="mt-0.5 text-sm text-ink/60">dès {fcfa(c.minPrice)}</p>}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Immanquables */}
      {hasProducts ? (
        <section className="container-x mt-20">
          <div className="flex items-end justify-between gap-4"><h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Nos immanquables.</h2><Link href="/products" className="shrink-0 text-sm font-semibold text-brand hover:underline">Tout voir</Link></div>
          <div className="mt-8"><ProductGrid products={picks} /></div>
        </section>
      ) : (
        <section className="container-x mt-20 rounded-3xl bg-soft px-6 py-16 text-center">
          <p className="text-lg font-bold">Le catalogue arrive bientôt.</p>
          <p className="mt-1 text-muted">Les produits publiés depuis l'espace administrateur apparaîtront ici automatiquement.</p>
        </section>
      )}

      {/* Neuf ou occasion */}
      {(newStats.count > 0 || usedStats.count > 0) && (
        <section className="container-x mt-20">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Neuf ou occasion ?</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {[
              ["Neuf", "Appareils neufs, avec ou sans emballage scellé.", newStats, "/products?condition=new", "bg-ink text-white"],
              ["Occasion", "Appareils d'occasion à prix réduit.", usedStats, "/products?condition=used", "bg-brand-soft"],
            ].map(([title, text, st, href, tone]) => {
              const stats = st as typeof newStats;
              return stats.count > 0 ? (
                <Link key={title as string} href={href as string} className={`group flex min-h-56 flex-col justify-between rounded-3xl p-7 transition duration-300 hover:-translate-y-1 sm:p-9 ${tone}`}>
                  <div><h3 className="text-3xl font-extrabold tracking-tight">{title as string}</h3><p className="mt-2 max-w-xs opacity-70">{text as string}</p></div>
                  <p className="mt-8 flex items-center justify-between font-semibold"><span>{stats.count} produit{stats.count > 1 ? "s" : ""}{stats.min != null && ` · dès ${fcfa(stats.min)}`}</span><IconArrow className="transition group-hover:translate-x-1" /></p>
                </Link>
              ) : null;
            })}
          </div>
        </section>
      )}

      {/* Derniers arrivages */}
      {hasProducts && (
        <section className="container-x mt-20">
          <h2 className="mb-6 text-3xl font-extrabold tracking-tight sm:text-4xl">Derniers arrivages.</h2>
          <HomeTabs all={latest} neuf={latestNew} used={latestUsed} />
        </section>
      )}

      {/* Boutique */}
      {(s.address || s.hours) && (
        <section className="container-x mt-20">
          <div className="grid gap-6 rounded-3xl bg-soft p-7 sm:p-10 md:grid-cols-2">
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Venez toucher avant d'acheter.</h2>
              <p className="mt-3 max-w-md text-ink/65">Passez en boutique pour voir les appareils et être conseillé.</p>
            </div>
            <div className="rounded-2xl bg-white p-6">
              <p className="font-bold">{s.shopName}</p>
              {s.address && <p className="mt-1 text-ink/70">{s.address}</p>}
              {s.hours && <p className="mt-3 whitespace-pre-line text-sm text-ink/70">{s.hours}</p>}
              <div className="mt-5 flex flex-wrap gap-2">
                {s.address && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.shopName} ${s.address}`)}`} target="_blank" rel="noopener noreferrer" className="btn-dark min-h-10"><IconPin className="size-4" />Itinéraire</a>}
                {s.whatsapp && <a href={waLink(s.whatsapp)} target="_blank" rel="noopener noreferrer" className="btn-ghost min-h-10"><IconChat className="size-4" />WhatsApp</a>}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* FAQ */}
      {faq.length > 0 && (
        <section className="container-x mt-20 max-w-3xl">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Questions fréquentes</h2>
          <div className="mt-8 divide-y divide-line border-y border-line">
            {faq.map((f) => (
              <details key={f.q} className="group py-1">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 font-semibold">{f.q}<span className="text-2xl text-muted transition group-open:rotate-45">+</span></summary>
                <p className="pb-5 pr-8 leading-relaxed text-ink/70">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
