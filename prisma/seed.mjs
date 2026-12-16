// Initialise uniquement les catégories de départ et la ligne des paramètres.
// Aucun produit fictif. Relançable sans risque.
import "dotenv/config";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { pgOptions } from "../scripts/pg-options.mjs";

const categories = [
  ["iPhone", "iphone"],
  ["iPad", "ipad"],
  ["MacBook", "macbook"],
  ["iMac", "imac"],
  ["AirPods et audio", "airpods-audio"],
  ["Apple Watch", "apple-watch"],
  ["Accessoires", "accessoires"],
];

const db = new pg.Client(pgOptions(process.env.DIRECT_URL || process.env.DATABASE_URL));
await db.connect();
try {
  await db.query(`INSERT INTO site_settings (id, updated_at) VALUES (1, now()) ON CONFLICT (id) DO NOTHING`);
  const { rows } = await db.query(`SELECT count(*)::int AS n FROM categories`);
  if (rows[0].n === 0) {
    for (const [i, [name, slug]] of categories.entries()) {
      await db.query(`INSERT INTO categories (id, name, slug, position) VALUES ($1,$2,$3,$4) ON CONFLICT (slug) DO NOTHING`, [randomUUID(), name, slug, i]);
    }
    console.log("Catégories initiales créées.");
  }
} finally {
  await db.end();
}
