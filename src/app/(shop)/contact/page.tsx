import type { Metadata } from "next";
import { IconChat, IconPin } from "@/components/icons";
import { getSettings } from "@/lib/shop";
import { waLink } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Contact" };

export default async function ContactPage() {
  const s = await getSettings();
  const socials = [["Facebook", s.facebook], ["Instagram", s.instagram], ["TikTok", s.tiktok], ["YouTube", s.youtube]].filter(([, u]) => u);
  const empty = !s.whatsapp && !s.phone && !s.hours && !socials.length;
  return (
    <div className="container-x max-w-3xl pt-10 sm:pt-16">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Nous contacter</h1>
      {s.description && <p className="mt-3 text-ink/70">{s.description}</p>}
      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {s.address && <div className="card p-6"><IconPin className="text-brand" /><p className="mt-3 font-bold">Adresse</p><p className="mt-1 text-ink/70">{s.address}</p></div>}
        {s.hours && <div className="card p-6"><p className="font-bold">Horaires</p><p className="mt-1 whitespace-pre-line text-ink/70">{s.hours}</p></div>}
        {s.phone && <div className="card p-6"><p className="font-bold">Téléphone</p><a href={`tel:${s.phone.replace(/[^\d+]/g, "")}`} className="mt-1 block text-brand hover:underline">{s.phone}</a></div>}
        {s.delivery && <div className="card p-6"><p className="font-bold">Livraison</p><p className="mt-1 whitespace-pre-line text-ink/70">{s.delivery}</p></div>}
      </div>
      {s.whatsapp && <a href={waLink(s.whatsapp, `Bonjour ${s.shopName}, j'ai une question.`)} target="_blank" rel="noopener noreferrer" className="btn-primary mt-8"><IconChat className="size-[18px]" />Écrire sur WhatsApp</a>}
      {socials.length > 0 && <div className="mt-6 flex flex-wrap gap-2">{socials.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer" className="btn-ghost">{n}</a>)}</div>}
      {empty && <p className="mt-8 rounded-2xl bg-soft p-5 text-sm text-ink/70">Les coordonnées de la boutique seront affichées ici dès qu'elles seront renseignées.</p>}
    </div>
  );
}
