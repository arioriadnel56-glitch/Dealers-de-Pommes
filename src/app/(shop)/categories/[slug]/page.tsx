import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Catalog } from "@/components/catalog";
import { db } from "@/lib/db";
import { catalog, getCategories, type CatalogParams } from "@/lib/shop";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = await db.category.findUnique({ where: { slug: (await params).slug } });
  return { title: c?.name ?? "Catégorie" };
}

export default async function CategoryPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<CatalogParams> }) {
  const { slug } = await params;
  const category = await db.category.findUnique({ where: { slug } });
  if (!category) notFound();
  const sp = { ...(await searchParams), category: slug };
  const [data, categories] = await Promise.all([catalog(sp), getCategories()]);
  return <Catalog title={category.name} basePath={`/categories/${slug}`} sp={sp} data={data} categories={categories} />;
}
