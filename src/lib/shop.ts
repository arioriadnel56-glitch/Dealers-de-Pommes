import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "./db";

/**
 * Lectures publiques mises en cache (60 s au maximum) : la boutique reste rapide sous forte affluence.
 * Chaque modification faite dans l'administration invalide aussitôt le cache (tag « shop »),
 * donc le site public reflète les changements immédiatement.
 * Note : le cache sérialise en JSON, les dates y deviennent des chaînes (aucune date n'est utilisée à l'affichage public).
 */
export const SHOP_TAG = "shop";
const cached = <A extends unknown[], R>(fn: (...a: A) => Promise<R>, key: string) =>
  unstable_cache(fn, [key], { tags: [SHOP_TAG], revalidate: 60 }) as unknown as (...a: A) => Promise<R>;

export const DEFAULT_ADVANTAGES = [
  "Spécialiste Apple|iPhone, iPad, MacBook, AirPods et accessoires.",
  "Conseil sur WhatsApp|Posez vos questions directement au vendeur.",
  "Boutique à Cotonou|Venez voir les appareils avant d'acheter.",
  "Prix en FCFA|Le prix est indiqué sur chaque fiche produit.",
].join("\n");

const DEFAULT_PHRASES = ["Votre prochain Apple commence ici.", "Une question ? Écrivez-nous sur WhatsApp.", "Choisissez, commandez, c'est simple."];
export const parsePhrases = (raw: string) => {
  const list = raw.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 5);
  return list.length ? list : DEFAULT_PHRASES;
};

export const parseAdvantages = (raw: string) =>
  (raw.trim() || DEFAULT_ADVANTAGES).split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 4).map((l) => {
    const [title, ...rest] = l.split("|");
    return { title: title!.trim(), text: rest.join("|").trim() };
  });

const loadSettings = cached(
  async () => (await db.siteSettings.findUnique({ where: { id: 1 } })) ?? db.siteSettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } }),
  "settings",
);
export const getSettings = cache(loadSettings);
/** Pour l'administration : lecture directe, jamais de donnée en cache. */
export const getSettingsFresh = cache(async () => (await db.siteSettings.findUnique({ where: { id: 1 } })) ?? db.siteSettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } }));

const loadCategories = cached(async () => {
  const [cats, mins] = await Promise.all([
    db.category.findMany({
      orderBy: [{ position: "asc" }, { name: "asc" }],
      include: { _count: { select: { products: { where: { status: "PUBLISHED" } } } } },
    }),
    db.product.groupBy({ by: ["categoryId"], where: { status: "PUBLISHED" }, _min: { price: true } }),
  ]);
  const min = new Map(mins.map((m) => [m.categoryId, m._min.price]));
  return cats.map((c) => ({ ...c, minPrice: min.get(c.id) ?? null }));
}, "categories");
export const getCategories = cache(loadCategories);

export const cardInclude = {
  category: { select: { name: true, slug: true } },
  images: { orderBy: [{ isPrimary: "desc" }, { position: "asc" }], take: 2 },
} satisfies Prisma.ProductInclude;

export type CardProduct = Prisma.ProductGetPayload<{ include: typeof cardInclude }>;

export { isBuyable } from "./product-utils";

export const findProducts = cached(
  (where: Prisma.ProductWhereInput, take: number, orderBy: Prisma.ProductOrderByWithRelationInput[] = [{ publishedAt: "desc" }]) =>
    db.product.findMany({ where: { AND: [{ status: "PUBLISHED" }, where] }, include: cardInclude, orderBy, take }),
  "products",
);

export const getProduct = cached(
  (slug: string) => db.product.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: { category: true, images: { orderBy: [{ isPrimary: "desc" }, { position: "asc" }] } },
  }),
  "product",
);

export const getHomeData = cached(async () => {
  const now = new Date();
  const [promos, featured, latest, latestNew, latestUsed, newStats, usedStats] = await Promise.all([
    db.promotion.findMany({
      where: { active: true, AND: [{ OR: [{ startsAt: null }, { startsAt: { lte: now } }] }, { OR: [{ endsAt: null }, { endsAt: { gte: now } }] }] },
      orderBy: [{ position: "asc" }, { createdAt: "desc" }],
      take: 6,
    }),
    findProducts({ featured: true }, 8),
    findProducts({}, 8),
    findProducts({ condition: { in: ["SEALED", "NEW"] } }, 8),
    findProducts({ condition: "USED" }, 8),
    db.product.aggregate({ where: { status: "PUBLISHED", condition: { in: ["SEALED", "NEW"] } }, _count: true, _min: { price: true } }),
    db.product.aggregate({ where: { status: "PUBLISHED", condition: "USED" }, _count: true, _min: { price: true } }),
  ]);
  return {
    promos, featured, latest, latestNew, latestUsed,
    newStats: { count: newStats._count, min: newStats._min.price },
    usedStats: { count: usedStats._count, min: usedStats._min.price },
  };
}, "home");

export const PAGE_SIZE = 12;
export type CatalogParams = { q?: string; category?: string; min?: string; max?: string; sort?: string; page?: string; condition?: string };

export const catalog = cached(async (params: CatalogParams) => {
  const num = (v?: string) => (v && /^\d{1,9}$/.test(v) ? Number(v) : undefined);
  const q = params.q?.trim().slice(0, 80);
  const where: Prisma.ProductWhereInput = {
    status: "PUBLISHED",
    ...(params.category ? { category: { slug: params.category.slice(0, 80) } } : {}),
    price: { gte: num(params.min), lte: num(params.max) },
    ...(params.condition === "new" ? { condition: { in: ["SEALED", "NEW"] as ("SEALED" | "NEW")[] } } : params.condition === "used" ? { condition: "USED" as const } : {}),
    ...(q
      ? { AND: q.split(/\s+/).slice(0, 6).map((w) => ({ OR: (["name", "brand", "model", "description"] as const).map((f) => ({ [f]: { contains: w, mode: "insensitive" as const } })) })) }
      : {}),
  };
  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    params.sort === "price-asc" ? [{ price: "asc" }, { id: "asc" }]
    : params.sort === "price-desc" ? [{ price: "desc" }, { id: "asc" }]
    : [{ publishedAt: "desc" }, { id: "asc" }];
  const total = await db.product.count({ where });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, num(params.page) ?? 1));
  const products = await db.product.findMany({ where, orderBy, include: cardInclude, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE });
  return { products, total, page, pages };
}, "catalog");
