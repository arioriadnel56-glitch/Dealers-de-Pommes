import type { Metadata } from "next";
import Link from "next/link";
import { ProductGrid } from "@/components/product-card";
import { Catalog } from "@/components/catalog";
import { catalog, getCategories, type CatalogParams } from "@/lib/shop";

export const metadata: Metadata = { title: "Produits" };

export default async function ProductsPage({ searchParams }: { searchParams: Promise<CatalogParams & { focus?: string }> }) {
  const sp = await searchParams;
  const [data, categories] = await Promise.all([catalog(sp), getCategories()]);
  return <Catalog title="Tous les produits" basePath="/products" sp={sp} data={data} categories={categories} showCategoryFilter />;
}
