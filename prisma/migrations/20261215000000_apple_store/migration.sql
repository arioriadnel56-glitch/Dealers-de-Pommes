-- État du produit (Neuf scellé / Neuf / Occasion), slogan et FAQ configurables.
CREATE TYPE "Condition" AS ENUM ('SEALED', 'NEW', 'USED');

ALTER TABLE "products" ADD COLUMN "condition" "Condition" NOT NULL DEFAULT 'NEW';
CREATE INDEX "products_condition_idx" ON "products"("condition");

ALTER TABLE "site_settings"
  ADD COLUMN "tagline" TEXT NOT NULL DEFAULT 'Spécialiste Apple à Cotonou',
  ADD COLUMN "faq" TEXT NOT NULL DEFAULT '';
