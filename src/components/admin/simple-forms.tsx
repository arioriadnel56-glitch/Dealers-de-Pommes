"use client";
import { useForm } from "./use-form";
import { useState } from "react";
import { saveCategory, savePromotion, saveSettings } from "@/app/admin/(panel)/actions";
import { Alert, PasswordForm } from "./auth-forms";
import { BRAND_PRESETS } from "@/lib/brand";
import { ImageField } from "./image-field";

export function CategoryForm({ category }: { category?: { id: string; name: string; position: number; imageUrl: string | null } }) {
  const [state, action, pending] = useForm(saveCategory);
  const [busy, setBusy] = useState(false);
  return (
    <form onSubmit={action} className="space-y-4">
      {category && <><input type="hidden" name="id" value={category.id} /><input type="hidden" name="position" value={category.position} /></>}
      <div><label className="label">Nom</label><input name="name" required maxLength={60} defaultValue={category?.name} className="field" /></div>
      <ImageField folder="categories" current={category?.imageUrl} label="Image de la catégorie" hint="Facultatif. Image carrée sur fond clair (800 × 800 px conseillé), ex. un appareil détouré." onBusy={setBusy} size={800} />
      <Alert state={state} />
      <button disabled={pending || busy} className="btn-primary">{pending ? "…" : category ? "Enregistrer" : "Créer la catégorie"}</button>
    </form>
  );
}

type Promo = { id: string; title: string; subtitle: string; link: string; active: boolean; position: number; startsAt: string; endsAt: string; imageUrl: string | null };
export function PromotionForm({ promo }: { promo?: Promo }) {
  const [state, action, pending] = useForm(savePromotion);
  const [busy, setBusy] = useState(false);
  return (
    <form onSubmit={action} className="grid gap-4 sm:grid-cols-2">
      {promo && <input type="hidden" name="id" value={promo.id} />}
      <div className="sm:col-span-2"><label className="label">Titre</label><input name="title" required maxLength={80} defaultValue={promo?.title} className="field" /></div>
      <div className="sm:col-span-2"><label className="label">Sous-titre</label><input name="subtitle" maxLength={200} defaultValue={promo?.subtitle} className="field" /></div>
      <div><label className="label">Lien du bouton</label><input name="link" defaultValue={promo?.link ?? "/products"} className="field" /></div>
      <div><label className="label">Ordre</label><input name="position" type="number" min={0} defaultValue={promo?.position ?? 0} className="field" /></div>
      <div><label className="label">Début <span className="font-normal text-muted">(facultatif)</span></label><input name="startsAt" type="datetime-local" defaultValue={promo?.startsAt} className="field" /></div>
      <div><label className="label">Fin <span className="font-normal text-muted">(facultatif)</span></label><input name="endsAt" type="datetime-local" defaultValue={promo?.endsAt} className="field" /></div>
      <div className="sm:col-span-2"><ImageField folder="promotions" current={promo?.imageUrl} label="Image de la bannière" shape="wide" hint="Facultatif. Image paysage (1920 × 800 px conseillé, sujet au centre). Un voile sombre garde le texte lisible ; sans image, la bannière prend une couleur unie." onBusy={setBusy} /></div>
      <label className="flex min-h-11 items-center gap-3 sm:col-span-2"><input type="checkbox" name="active" defaultChecked={promo?.active ?? true} className="size-5 accent-brand" /><span className="font-medium">Active</span></label>
      <div className="space-y-3 sm:col-span-2"><Alert state={state} /><button disabled={pending || busy} className="btn-primary">{pending ? "…" : promo ? "Enregistrer" : "Créer la promotion"}</button></div>
    </form>
  );
}

type S = { shopName: string; logoUrl: string | null; whatsapp: string; phone: string; address: string; hours: string; description: string; delivery: string; facebook: string; instagram: string; tiktok: string; youtube: string; advantages: string; tagline: string; faq: string; brandColor: string; logoHasName: boolean; footerPhrases: string };
export function SettingsForm({ s }: { s: S }) {
  const [state, action, pending] = useForm(saveSettings);
  const [busy, setBusy] = useState(false);
  return (
    <form onSubmit={action} className="space-y-6">
      <section className="card space-y-5 p-4 sm:p-6">
        <h2 className="font-bold">Identité de la boutique</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label className="label">Nom de la boutique</label><input name="shopName" required maxLength={80} defaultValue={s.shopName} className="field" /></div>
          <div><label className="label">Slogan</label><input name="tagline" maxLength={120} defaultValue={s.tagline} className="field" /></div>
        </div>
        <ImageField folder="logo" current={s.logoUrl} label="Logo" shape="logo" transparent size={600} onBusy={setBusy}
          hint="PNG ou WebP à fond transparent, 600 px de large conseillé. Il s'affiche en haut du site, dans le pied de page, sur l'onglet du navigateur et dans l'administration." />
        <label className="flex min-h-11 items-start gap-3"><input type="checkbox" name="logoHasName" defaultChecked={s.logoHasName} className="mt-1 size-5 accent-brand" />
          <span><span className="font-medium">Mon logo contient déjà le nom de la boutique</span><span className="block text-sm text-muted">Coché : seul le logo est affiché. Décoché : le nom s'affiche à côté du logo.</span></span></label>
        <fieldset>
          <legend className="label">Couleur principale</legend>
          <div className="flex flex-wrap gap-3">
            {BRAND_PRESETS.map((c) => (
              <label key={c.value} className="cursor-pointer">
                <input type="radio" name="brandColor" value={c.value} defaultChecked={s.brandColor.toLowerCase() === c.value.toLowerCase()} className="peer sr-only" />
                <span className="flex items-center gap-2 rounded-full border border-line bg-white py-1.5 pl-1.5 pr-4 text-sm font-semibold transition peer-checked:border-ink peer-checked:ring-2 peer-checked:ring-ink/10 peer-focus-visible:ring-4 peer-focus-visible:ring-brand/30">
                  <span className="size-7 rounded-full" style={{ background: c.value }} />{c.name}
                </span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">Boutons, liens et accents du site et de l'administration.</p>
        </fieldset>
        <div><label className="label">Description</label><textarea name="description" rows={3} maxLength={1000} defaultValue={s.description} className="field" /></div>
      </section>
      <section className="card grid gap-4 p-4 sm:grid-cols-2 sm:p-6">
        <h2 className="font-bold sm:col-span-2">Contact</h2>
        <div><label className="label">Numéro WhatsApp</label><input name="whatsapp" inputMode="tel" placeholder="Avec l'indicatif pays, ex. 229XXXXXXXX" defaultValue={s.whatsapp} className="field" /><p className="mt-1 text-xs text-muted">Les commandes des clients seront envoyées à ce numéro.</p></div>
        <div><label className="label">Téléphone</label><input name="phone" inputMode="tel" defaultValue={s.phone} className="field" /></div>
        <div className="sm:col-span-2"><label className="label">Adresse</label><input name="address" maxLength={200} defaultValue={s.address} className="field" /></div>
        <div className="sm:col-span-2"><label className="label">Horaires</label><textarea name="hours" rows={2} maxLength={300} defaultValue={s.hours} className="field" /></div>
        <div className="sm:col-span-2"><label className="label">Informations de livraison</label><textarea name="delivery" rows={3} maxLength={1500} defaultValue={s.delivery} className="field" /></div>
      </section>
      <section className="card grid gap-4 p-4 sm:grid-cols-2 sm:p-6">
        <h2 className="font-bold sm:col-span-2">Réseaux sociaux <span className="font-normal text-muted">(adresses https://)</span></h2>
        {(["facebook", "instagram", "tiktok", "youtube"] as const).map((k) => <div key={k}><label className="label">{({ facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube" })[k]} <span className="font-normal text-muted">(lien de votre page, facultatif)</span></label><input name={k} type="url" placeholder="https://" defaultValue={s[k]} className="field" /></div>)}
      </section>
      <section className="card p-4 sm:p-6">
        <h2 className="font-bold">Avantages affichés sur l'accueil</h2>
        <p className="mb-3 mt-1 text-sm text-muted">Une ligne par avantage, au format « Titre|Texte » (4 maximum affichés). Laissez vide pour le texte par défaut.</p>
        <textarea name="advantages" rows={4} maxLength={800} defaultValue={s.advantages} className="field" />
      </section>
      <section className="card p-4 sm:p-6">
        <h2 className="font-bold">Questions fréquentes</h2>
        <p className="mb-3 mt-1 text-sm text-muted">Une ligne par question, au format « Question|Réponse ». Laissez vide pour masquer la section.</p>
        <textarea name="faq" rows={6} maxLength={4000} defaultValue={s.faq} className="field" />
      </section>
      <section className="card space-y-3 p-4 sm:p-6">
        <h2 className="font-bold">Phrases d&apos;accroche du pied de page</h2>
        <p className="text-sm text-muted">Une phrase par ligne (5 maximum, courtes). Elles s&apos;affichent en grand en bas du site et changent toutes les quelques secondes. Laissez vide pour utiliser les phrases proposées.</p>
        <textarea name="footerPhrases" rows={4} maxLength={600} placeholder={"Votre prochain Apple commence ici.\nUne question ? Écrivez-nous sur WhatsApp."} defaultValue={s.footerPhrases} className="field" />
      </section>
      <Alert state={state} />
      <button disabled={pending || busy} className="btn-primary">{pending ? "Enregistrement…" : "Enregistrer les paramètres"}</button>
    </form>
  );
}

export { PasswordForm };
