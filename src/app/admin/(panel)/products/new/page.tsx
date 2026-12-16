import { ProductForm, emptyProduct } from "@/components/admin/product-form";
import { db } from "@/lib/db";
import { cloudinaryConfigured } from "@/lib/cloudinary";

export const metadata = { title: "Nouveau produit" };

export default async function NewProduct() {
  const categories = await db.category.findMany({ orderBy: [{ position: "asc" }, { name: "asc" }], select: { id: true, name: true } });
  return (
    <div className="animate-rise space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Nouveau produit</h1>
      <ProductForm product={emptyProduct} categories={categories} storageReady={cloudinaryConfigured()} />
    </div>
  );
}
