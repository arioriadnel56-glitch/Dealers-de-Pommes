import { z } from "zod";

const text = (max: number) => z.string().trim().max(max, `${max} caractères maximum.`);
const required = (label: string, max: number) => text(max).min(1, `${label} est obligatoire.`);
const amount = z.coerce.number({ error: "Montant invalide." }).int("Nombre entier attendu.").min(0).max(2_000_000_000);
const optionalAmount = z.preprocess((v) => (v === "" || v == null ? null : v), amount.nullable());
const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());
const url = text(300).refine((v) => v === "" || /^https:\/\/[^\s]+$/i.test(v), "L'adresse doit commencer par https://");
export const id = z.string().regex(/^[a-z0-9-]{8,64}$/i, "Identifiant invalide.");

export const email = z.string().trim().toLowerCase().pipe(z.email("E-mail invalide.").max(200));
export const password = z.string().min(10, "10 caractères minimum.").max(200);

export const loginSchema = z.object({ email, password: z.string().min(1).max(200) });
export const newUserSchema = z.object({ name: required("Le nom", 80), email, password });

export const productSchema = z.object({
  name: required("Le nom", 120),
  description: text(5000),
  price: z.preprocess((v) => (v === "" ? undefined : v), amount.refine((n) => n > 0, "Le prix est obligatoire.")),
  oldPrice: optionalAmount,
  categoryId: z.preprocess((v) => (v === "" || v == null ? null : v), id.nullable()),
  brand: text(60),
  model: text(80),
  available: checkbox,
  stock: optionalAmount,
  status: z.enum(["DRAFT", "PUBLISHED"]),
  featured: checkbox,
  condition: z.enum(["SEALED", "NEW", "USED"]).default("NEW"),
});

export const categorySchema = z.object({
  name: required("Le nom", 60),
  position: z.coerce.number().int().min(0).max(9999).default(0),
});

export const promotionSchema = z.object({
  title: required("Le titre", 80),
  subtitle: text(200),
  link: text(300).refine((v) => /^\/(?!\/)/.test(v) || /^https:\/\//i.test(v), "Lien interne (/…) ou https://"),
  active: checkbox,
  startsAt: z.string().max(30),
  endsAt: z.string().max(30),
  position: z.coerce.number().int().min(0).max(9999).default(0),
});

export const settingsSchema = z.object({
  shopName: required("Le nom", 80),
  whatsapp: text(30).refine((v) => v === "" || /^\d{8,15}$/.test(v.replace(/[\s+().-]/g, "")), "Numéro invalide : indiquez l'indicatif pays."),
  phone: text(30).refine((v) => v === "" || /^[\d\s+().-]{6,}$/.test(v), "Numéro invalide."),
  address: text(200),
  hours: text(300),
  description: text(1000),
  delivery: text(1500),
  facebook: url,
  instagram: url,
  tiktok: url,
  youtube: url,
  advantages: text(800),
  tagline: text(120),
  brandColor: z.string().regex(/^#[0-9a-f]{6}$/i, "Couleur invalide.").default("#0066E6"),
  logoHasName: checkbox,
  faq: text(4000),
  footerPhrases: text(600),
});

export const orderSchema = z.object({
  customerName: required("Votre nom", 80),
  customerPhone: text(30).refine((v) => /^[\d\s+().-]{8,}$/.test(v), "Numéro de téléphone invalide."),
  address: text(200).default(""),
  note: text(500).default(""),
  items: z.array(z.object({ productId: id, quantity: z.number().int().min(1).max(99) })).min(1, "Le panier est vide.").max(30),
});

export const firstError = (e: z.ZodError) => {
  const issue = e.issues[0];
  return issue ? issue.message : "Données invalides.";
};
