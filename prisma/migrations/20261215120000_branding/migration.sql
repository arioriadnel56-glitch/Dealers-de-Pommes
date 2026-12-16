-- Couleur principale choisie par le propriétaire et option d'affichage du logo.
ALTER TABLE "site_settings"
  ADD COLUMN "brand_color" TEXT NOT NULL DEFAULT '#0066E6',
  ADD COLUMN "logo_has_name" BOOLEAN NOT NULL DEFAULT false;
