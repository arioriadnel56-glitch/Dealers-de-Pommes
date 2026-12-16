import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/product-form";
import { db } from "@/lib/db";
import { cloudinaryConfigured } from "@/lib/cloudinary";

export const metadata = { title: "Modifier le produit" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [p, categories] = await Promise.all([
    db.product.findUnique({ where: { id }, include: { images: { orderBy: [{ isPrimary: "desc" }, { position: "asc" }] } } }),
    db.category.findMany({ orderBy: [{ position: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
  ]);
  if (!p) notFound();
  return (
    <div className="animate-rise space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Modifier le produit</h1>
      <ProductForm storageReady={cloudinaryConfigured()} categories={categories}
        product={{ ...p, images: p.images.map((i) => ({ id: i.id, key: i.key, thumbKey: i.thumbKey, thumbUrl: i.thumbUrl })) }} />
    </div>
  );
}
