import Link from "next/link";
import { CartLink, CartProvider } from "@/components/cart";
import { BrandMark } from "@/components/brand-mark";
import { FooterPhrases } from "@/components/footer-phrases";
import { InstallButton } from "@/components/pwa";
import { IconFacebook, IconInstagram, IconPin, IconSearch, IconTikTok, IconWhatsApp, IconYouTube } from "@/components/icons";
import { MobileMenu } from "@/components/mobile-menu";
import { getCategories, getSettings, parsePhrases } from "@/lib/shop";
import { waLink } from "@/lib/whatsapp";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [s, categories] = await Promise.all([getSettings(), getCategories()]);
  const socials = ([["TikTok", s.tiktok, IconTikTok], ["Instagram", s.instagram, IconInstagram], ["Facebook", s.facebook, IconFacebook], ["YouTube", s.youtube, IconYouTube]] as const).filter(([, u]) => u);
  const navLink = "rounded-full px-3.5 py-2 text-sm font-semibold text-ink/70 transition hover:bg-soft hover:text-ink";
  return (
    <CartProvider>
      <div className="bg-ink text-xs text-white">
        <div className="container-x flex h-9 items-center justify-between gap-4">
          {s.whatsapp
            ? <a href={waLink(s.whatsapp, `Bonjour ${s.shopName}, j'aimerais un conseil avant de commander.`)} target="_blank" rel="noopener noreferrer" className="font-semibold hover:underline">Conseil et commande sur WhatsApp →</a>
            : <span className="font-semibold">{s.tagline}</span>}
          <p className="hidden items-center gap-4 text-white/70 sm:flex">
            {s.address && <span className="flex items-center gap-1.5"><IconPin className="size-3.5" />{s.address}</span>}
            {s.phone && <a href={`tel:${s.phone.replace(/[^\d+]/g, "")}`} className="hover:text-white">{s.phone}</a>}
          </p>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur-xl">
        <div className="container-x flex h-16 items-center gap-2 sm:gap-4">
          <MobileMenu categories={categories} />
          <Link href="/" className="shrink-0" aria-label={`${s.shopName}, accueil`}><BrandMark s={s} tagline /></Link>
          <form action="/products" className="ml-4 hidden max-w-xl flex-1 lg:block">
            <label className="relative block">
              <IconSearch className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted" />
              <input name="q" type="search" placeholder="Rechercher un iPhone, un iPad, des AirPods…" className="field rounded-full bg-soft pl-11 focus:bg-white" />
            </label>
          </form>
          <Link href="/products?focus=search" className="ml-auto grid size-11 place-items-center rounded-full hover:bg-soft lg:hidden" aria-label="Rechercher"><IconSearch /></Link>
          <div className="lg:ml-auto"><CartLink /></div>
        </div>
        <nav className="container-x hidden h-11 items-center gap-1 lg:flex" aria-label="Catégories">
          <Link href="/products" className={`${navLink} !text-ink`}>Tout voir</Link>
          {categories.map((c) => <Link key={c.id} href={`/categories/${c.slug}`} className={navLink}>{c.name}</Link>)}
          <Link href="/products?condition=used" className={navLink}>Occasions</Link>
          <Link href="/contact" className={`${navLink} ml-auto`}>Boutique et contact</Link>
        </nav>
      </header>

      <main>{children}</main>

      <footer className="mt-24 bg-ink pb-24 text-white sm:pb-0">
        <div className="container-x grid gap-10 py-14 md:grid-cols-4">
          <div className="md:col-span-2">
            <BrandMark s={s} onDark className="h-10 max-w-[12rem]" />
            <p className="mt-3 text-sm text-white/60">{s.tagline}</p>
            {s.description && <p className="mt-4 max-w-md text-sm leading-relaxed text-white/70">{s.description}</p>}
            {s.hours && <p className="mt-4 whitespace-pre-line text-sm text-white/70">{s.hours}</p>}
            <InstallButton className="mt-5" />
            {socials.length > 0 && (
              <ul className="mt-5 flex flex-wrap gap-3" aria-label="Nos réseaux sociaux">
                {socials.map(([n, u, Icon]) => (
                  <li key={n}>
                    <a href={u} target="_blank" rel="noopener noreferrer" aria-label={`${s.shopName} sur ${n}`} title={n} className="grid size-11 place-items-center rounded-full bg-white/10 text-white transition hover:-translate-y-0.5 hover:bg-white hover:text-ink">
                      <Icon className="size-5" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="text-sm">
            <p className="font-bold">Boutique</p>
            <ul className="mt-3 space-y-2 text-white/70">
              <li><Link href="/products" className="hover:text-white">Tout voir</Link></li>
              {categories.map((c) => <li key={c.id}><Link href={`/categories/${c.slug}`} className="hover:text-white">{c.name}</Link></li>)}
              <li><Link href="/products?condition=used" className="hover:text-white">Occasions</Link></li>
            </ul>
          </div>
          <div className="text-sm">
            <p className="font-bold">Nous joindre</p>
            <ul className="mt-3 space-y-2 text-white/70">
              {s.whatsapp && <li><a href={waLink(s.whatsapp)} className="hover:text-white">WhatsApp</a></li>}
              {s.phone && <li><a href={`tel:${s.phone.replace(/[^\d+]/g, "")}`} className="hover:text-white">{s.phone}</a></li>}
              {s.address && <li>{s.address}</li>}
              <li><Link href="/contact" className="hover:text-white">Horaires et adresse</Link></li>
            </ul>
          </div>
        </div>
        <div className="container-x border-t border-white/10 py-10 sm:py-12">
          <FooterPhrases phrases={parsePhrases(s.footerPhrases)} />
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs text-white/50">© {new Date().getFullYear()} {s.shopName} · Prix en FCFA</div>
      </footer>

      {s.whatsapp && (
        <a
          href={waLink(s.whatsapp, `Bonjour ${s.shopName}, j'aimerais avoir des informations.`)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Discuter avec le vendeur sur WhatsApp"
          title="Discuter sur WhatsApp"
          className="group fixed bottom-4 right-4 z-50 grid size-16 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_10px_28px_rgba(37,211,102,0.5)] ring-4 ring-white/90 transition duration-300 hover:-translate-y-1 hover:scale-105 hover:bg-[#1ebe5b] active:scale-95 sm:bottom-6 sm:right-6"
        >
          <span aria-hidden className="absolute inset-0 -z-10 rounded-full bg-[#25D366] opacity-60 motion-safe:animate-ping [animation-duration:2.6s]" />
          <IconWhatsApp className="size-9 transition duration-300 group-hover:rotate-[-8deg]" />
        </a>
      )}
    </CartProvider>
  );
}
