"use server";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { logActivity, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { slugify } from "@/lib/format";
import { log } from "@/lib/log";
import { cleanupOrphans, consumeUploads, removeObjects, cloudinaryConfigured, publicUrl, verifyUpload } from "@/lib/cloudinary";
import { categorySchema, firstError, id, productSchema, promotionSchema, settingsSchema } from "@/lib/validation";
import { customerWaNumber } from "@/lib/whatsapp";
import type { FormState } from "../auth-actions";

const refresh = () => { updateTag("shop"); revalidatePath("/", "layout"); };
const fail = (e: unknown, fallback = "Une erreur est survenue. Réessayez."): FormState => {
  if (e instanceof Error && e.message && !/prisma|invalid .* invocation/i.test(e.message)) return { error: e.message };
  return { error: fallback };
};
const isRedirect = (e: unknown) => typeof e === "object" && e !== null && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_REDIRECT");

async function uniqueSlug(table: "product" | "category", base: string, exceptId?: string) {
  const model = table === "product" ? db.product : db.category;
  for (let n = 0; ; n++) {
    const slug = n === 0 ? base : `${base}-${n + 1}`;
    const hit = await (model as typeof db.product).findFirst({ where: { slug, ...(exceptId ? { id: { not: exceptId } } : {}) }, select: { id: true } });
    if (!hit) return slug;
  }
}

/* ───────────── Produits ───────────── */

const imagesSchema = z.array(z.object({ id: id.optional(), key: z.string().max(200), thumbKey: z.string().max(200) })).max(10);

export async function saveProduct(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireAdmin();
  try {
    const productId = z.string().max(64).optional().parse(fd.get("id") || undefined);
    const parsed = productSchema.safeParse(Object.fromEntries(fd));
    if (!parsed.success) return { error: firstError(parsed.error) };
    const images = imagesSchema.safeParse(JSON.parse(String(fd.get("images") || "[]")));
    if (!images.success) return { error: "Photos invalides." };
    const d = parsed.data;
    if (d.oldPrice != null && d.oldPrice <= d.price) return { error: "L'ancien prix doit être supérieur au prix actuel." };
    if (d.categoryId && !(await db.category.findUnique({ where: { id: d.categoryId }, select: { id: true } }))) return { error: "Catégorie introuvable." };
    if (!cloudinaryConfigured() && images.data.some((i) => !i.id)) return { error: "Le stockage d'images n'est pas configuré." };

    const existing = productId ? await db.product.findUnique({ where: { id: productId }, include: { images: true } }) : null;
    if (productId && !existing) return { error: "Produit introuvable." };

    // 1. Vérifie dans Cloudinary le contenu réel de chaque nouveau fichier.
    const fresh = images.data.filter((i) => !i.id);
    for (const i of fresh) { await verifyUpload("products", i.key); await verifyUpload("products", i.thumbKey); }
    const known = new Map((existing?.images ?? []).map((i) => [i.id, i]));
    for (const i of images.data) if (i.id && !known.has(i.id)) return { error: "Photo inconnue pour ce produit." };

    // 2. Enregistre produit + photos de façon atomique.
    const kept = images.data.filter((i) => i.id).map((i) => i.id!);
    const removed = (existing?.images ?? []).filter((i) => !kept.includes(i.id));
    const wasPublished = existing?.status === "PUBLISHED";
    const slug = existing && slugify(d.name) === slugify(existing.name) ? existing.slug : await uniqueSlug("product", slugify(d.name), existing?.id);
    const data = {
      name: d.name, slug, description: d.description, price: d.price, oldPrice: d.oldPrice, categoryId: d.categoryId,
      brand: d.brand, model: d.model, available: d.available, stock: d.stock, status: d.status, featured: d.featured, condition: d.condition,
      publishedAt: d.status === "PUBLISHED" ? (wasPublished ? existing!.publishedAt : new Date()) : null,
    };
    const saved = await db.$transaction(async (tx) => {
      const p = existing ? await tx.product.update({ where: { id: existing.id }, data }) : await tx.product.create({ data });
      if (removed.length) await tx.productImage.deleteMany({ where: { id: { in: removed.map((r) => r.id) } } });
      for (const [position, i] of images.data.entries()) {
        if (i.id) await tx.productImage.update({ where: { id: i.id }, data: { position, isPrimary: position === 0 } });
        else await tx.productImage.create({ data: { productId: p.id, key: i.key, thumbKey: i.thumbKey, url: publicUrl(i.key), thumbUrl: publicUrl(i.thumbKey), position, isPrimary: position === 0 } });
      }
      return p;
    });
    await consumeUploads(fresh.flatMap((i) => [i.key, i.thumbKey]));
    // 3. Nettoie Cloudinary des fichiers retirés.
    await removeObjects(removed.flatMap((r) => [r.key, r.thumbKey]));
    await logActivity(user.name, `${existing ? "Produit modifié" : "Produit créé"} : ${saved.name}`);
    refresh();
  } catch (e) {
    if (isRedirect(e)) throw e;
    log.error("product.save_failed", e);
    return fail(e);
  }
  redirect("/admin/products?saved=1");
}

export async function toggleProduct(fd: FormData) {
  const user = await requireAdmin();
  const productId = id.parse(fd.get("id"));
  const field = z.enum(["publish", "available", "featured"]).parse(fd.get("field"));
  const p = await db.product.findUniqueOrThrow({ where: { id: productId } });
  const data = field === "publish"
    ? p.status === "PUBLISHED" ? { status: "DRAFT" as const, publishedAt: null } : { status: "PUBLISHED" as const, publishedAt: new Date() }
    : field === "available" ? { available: !p.available } : { featured: !p.featured };
  await db.product.update({ where: { id: productId }, data });
  await logActivity(user.name, `${p.name} : ${field === "publish" ? (p.status === "PUBLISHED" ? "dépublié" : "publié") : field === "available" ? (p.available ? "mis en rupture" : "remis en vente") : "mise en avant modifiée"}`);
  refresh();
}

export async function updatePrice(fd: FormData) {
  const user = await requireAdmin();
  const productId = id.parse(fd.get("id"));
  const price = z.coerce.number().int().min(1).max(2_000_000_000).parse(fd.get("price"));
  const p = await db.product.findUniqueOrThrow({ where: { id: productId } });
  await db.product.update({ where: { id: productId }, data: { price, oldPrice: p.oldPrice != null && p.oldPrice <= price ? null : p.oldPrice } });
  await logActivity(user.name, `Prix de ${p.name} : ${p.price} → ${price} FCFA`);
  refresh();
}

export async function deleteProduct(fd: FormData) {
  const user = await requireAdmin();
  const productId = id.parse(fd.get("id"));
  const p = await db.product.findUnique({ where: { id: productId }, include: { images: true } });
  if (!p) return;
  await db.product.delete({ where: { id: productId } });
  await removeObjects(p.images.flatMap((i) => [i.key, i.thumbKey]));
  await logActivity(user.name, `Produit supprimé : ${p.name}`);
  refresh();
}

/* ───────────── Images uniques (catégories, promotions, logo) ───────────── */

async function resolveImage(fd: FormData, folder: "categories" | "promotions" | "logo", old: { key: string | null }) {
  const newKey = String(fd.get("imageKey") || "");
  const remove = fd.get("removeImage") === "1";
  if (newKey) {
    const url = await verifyUpload(folder, newKey);
    return { patch: { imageKey: newKey, imageUrl: url }, drop: old.key, consumed: newKey };
  }
  if (remove) return { patch: { imageKey: null, imageUrl: null }, drop: old.key, consumed: null };
  return { patch: {}, drop: null, consumed: null };
}

/* ───────────── Catégories ───────────── */

export async function saveCategory(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireAdmin();
  try {
    const categoryId = z.string().max(64).optional().parse(fd.get("id") || undefined);
    const parsed = categorySchema.safeParse(Object.fromEntries(fd));
    if (!parsed.success) return { error: firstError(parsed.error) };
    const existing = categoryId ? await db.category.findUnique({ where: { id: categoryId } }) : null;
    if (categoryId && !existing) return { error: "Catégorie introuvable." };
    const img = await resolveImage(fd, "categories", { key: existing?.imageKey ?? null });
    const slug = existing && slugify(parsed.data.name) === slugify(existing.name) ? existing.slug : await uniqueSlug("category", slugify(parsed.data.name), existing?.id);
    const count = await db.category.count();
    const data = { name: parsed.data.name, slug, ...img.patch };
    if (existing) await db.category.update({ where: { id: existing.id }, data: { ...data, position: parsed.data.position } });
    else await db.category.create({ data: { ...data, position: fd.get("position") ? parsed.data.position : count } });
    if (img.consumed) await consumeUploads([img.consumed]);
    await removeObjects([img.drop]);
    await logActivity(user.name, `${existing ? "Catégorie modifiée" : "Catégorie créée"} : ${parsed.data.name}`);
    refresh();
    return { ok: existing ? "Catégorie enregistrée." : "Catégorie créée." };
  } catch (e) { log.error("category.save_failed", e); return fail(e); }
}

export async function deleteCategory(fd: FormData) {
  const user = await requireAdmin();
  const c = await db.category.findUnique({ where: { id: id.parse(fd.get("id")) } });
  if (!c) return;
  await db.category.delete({ where: { id: c.id } }); // les produits restent, sans catégorie
  await removeObjects([c.imageKey]);
  await logActivity(user.name, `Catégorie supprimée : ${c.name}`);
  refresh();
}

export async function moveCategory(fd: FormData) {
  await requireAdmin();
  const cid = id.parse(fd.get("id"));
  const dir = fd.get("dir") === "up" ? -1 : 1;
  const all = await db.category.findMany({ orderBy: [{ position: "asc" }, { name: "asc" }], select: { id: true } });
  const i = all.findIndex((c) => c.id === cid);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= all.length) return;
  [all[i], all[j]] = [all[j]!, all[i]!];
  await db.$transaction(all.map((c, position) => db.category.update({ where: { id: c.id }, data: { position } })));
  refresh();
}

/* ───────────── Promotions ───────────── */

const toDate = (v: string) => (v ? new Date(v) : null);

export async function savePromotion(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireAdmin();
  try {
    const promoId = z.string().max(64).optional().parse(fd.get("id") || undefined);
    const parsed = promotionSchema.safeParse(Object.fromEntries(fd));
    if (!parsed.success) return { error: firstError(parsed.error) };
    const d = parsed.data;
    const startsAt = toDate(d.startsAt), endsAt = toDate(d.endsAt);
    if ((startsAt && isNaN(+startsAt)) || (endsAt && isNaN(+endsAt))) return { error: "Date invalide." };
    if (startsAt && endsAt && endsAt < startsAt) return { error: "La fin doit suivre le début." };
    const existing = promoId ? await db.promotion.findUnique({ where: { id: promoId } }) : null;
    if (promoId && !existing) return { error: "Promotion introuvable." };
    const img = await resolveImage(fd, "promotions", { key: existing?.imageKey ?? null });
    const data = { title: d.title, subtitle: d.subtitle, link: d.link || "/products", active: d.active, startsAt, endsAt, position: d.position, ...img.patch };
    if (existing) await db.promotion.update({ where: { id: existing.id }, data }); else await db.promotion.create({ data });
    if (img.consumed) await consumeUploads([img.consumed]);
    await removeObjects([img.drop]);
    await logActivity(user.name, `${existing ? "Promotion modifiée" : "Promotion créée"} : ${d.title}`);
    refresh();
    return { ok: "Promotion enregistrée." };
  } catch (e) { log.error("promotion.save_failed", e); return fail(e); }
}

export async function deletePromotion(fd: FormData) {
  const user = await requireAdmin();
  const p = await db.promotion.findUnique({ where: { id: id.parse(fd.get("id")) } });
  if (!p) return;
  await db.promotion.delete({ where: { id: p.id } });
  await removeObjects([p.imageKey]);
  await logActivity(user.name, `Promotion supprimée : ${p.title}`);
  refresh();
}

/* ───────────── Paramètres ───────────── */

export async function saveSettings(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireAdmin();
  try {
    const parsed = settingsSchema.safeParse(Object.fromEntries(fd));
    if (!parsed.success) return { error: firstError(parsed.error) };
    const old = await db.siteSettings.findUnique({ where: { id: 1 } });
    const img = await resolveImage(fd, "logo", { key: old?.logoKey ?? null });
    const patch = "imageKey" in img.patch ? { logoKey: img.patch.imageKey, logoUrl: img.patch.imageUrl } : {};
    const data = { ...parsed.data, whatsapp: parsed.data.whatsapp ? customerWaNumber(parsed.data.whatsapp) : "", ...patch };
    await db.siteSettings.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
    if (img.consumed) await consumeUploads([img.consumed]);
    await removeObjects([img.drop]);
    await logActivity(user.name, "Paramètres de la boutique modifiés");
    refresh();
    return { ok: "Paramètres enregistrés." };
  } catch (e) { log.error("settings.save_failed", e); return fail(e); }
}

/* ───────────── Commandes ───────────── */

export async function updateOrderStatus(fd: FormData) {
  const user = await requireAdmin();
  const orderId = id.parse(fd.get("id"));
  const status = z.enum(["PENDING", "CONFIRMED", "PREPARING", "SHIPPED", "COMPLETED", "CANCELLED"]).parse(fd.get("status"));
  await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(7002)`;
    const o = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });
    // Le stock est déduit à la confirmation et restitué si la commande est annulée ensuite.
    const shouldDeduct = status !== "PENDING" && status !== "CANCELLED";
    if (shouldDeduct && !o.stockDeducted) {
      for (const it of o.items) if (it.productId) await tx.$executeRaw`UPDATE products SET stock = GREATEST(stock - ${it.quantity}, 0) WHERE id = ${it.productId} AND stock IS NOT NULL`;
      await tx.order.update({ where: { id: orderId }, data: { status, stockDeducted: true } });
    } else if (!shouldDeduct && o.stockDeducted) {
      for (const it of o.items) if (it.productId) await tx.$executeRaw`UPDATE products SET stock = stock + ${it.quantity} WHERE id = ${it.productId} AND stock IS NOT NULL`;
      await tx.order.update({ where: { id: orderId }, data: { status, stockDeducted: false } });
    } else {
      await tx.order.update({ where: { id: orderId }, data: { status } });
    }
    await tx.activityLog.create({ data: { actor: user.name, message: `Commande ${o.reference} → ${status}` } });
  });
  refresh();
}

export async function runCleanup() {
  await requireAdmin();
  await cleanupOrphans();
}
