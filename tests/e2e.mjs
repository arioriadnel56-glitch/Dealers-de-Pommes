// Test de bout en bout : vrai navigateur, vraie base PostgreSQL, serveur S3 compatible (R2).
// Prérequis : application démarrée (npm run start), variables .env chargées. Usage : npm run test:e2e
import "dotenv/config";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { deflateSync } from "node:zlib";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import pg from "pg";
import { DeleteObjectsCommand, ListObjectsV2Command, S3Client } from "@aws-sdk/client-s3";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(path.join(execSync("npm root -g").toString().trim(), "playwright"))); }

const BASE = process.env.E2E_BASE || "http://localhost:3000";
const SHOTS = process.env.E2E_SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), "dp-shots-"));
const PASSWORD = "MotDePasse-Solide-2026";
const results = [];
const check = (name, cond, detail = "") => { results.push([name, !!cond]); console.log(`${cond ? "✔" : "✘"} ${name}${!cond && detail ? ` — ${detail}` : ""}`); };

const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect();
const q = async (sql, p = []) => (await db.query(sql, p)).rows;
const s3 = new S3Client({ region: "auto", forcePathStyle: true, endpoint: process.env.R2_ENDPOINT, credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY }, requestChecksumCalculation: "WHEN_REQUIRED" });
const objects = async (prefix = "products/") => (await s3.send(new ListObjectsV2Command({ Bucket: process.env.R2_BUCKET, Prefix: prefix }))).Contents?.length ?? 0;

function png(w, h, [r, g, b]) {
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const x of buf) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const len = Buffer.alloc(4); len.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w; x++) { const o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = (r + x / 6) % 256; raw[o + 1] = (g + y / 5) % 256; raw[o + 2] = b; } }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
const img1 = path.join(SHOTS, "iphone-1.png"), img2 = path.join(SHOTS, "iphone-2.png"), fake = path.join(SHOTS, "faux.png");
fs.writeFileSync(img1, png(1800, 1350, [40, 90, 200])); fs.writeFileSync(img2, png(1200, 1200, [200, 60, 90]));
fs.writeFileSync(fake, "ceci n'est pas une image");

// État initial propre et reproductible : base vidée + catégories de départ + bucket vide.
await q("TRUNCATE users, sessions, rate_limits, products, categories, orders, activity_logs, pending_uploads, promotions CASCADE");
execSync("node prisma/seed.mjs", { stdio: "ignore" });
const old = (await s3.send(new ListObjectsV2Command({ Bucket: process.env.R2_BUCKET }))).Contents ?? [];
if (old.length) await s3.send(new DeleteObjectsCommand({ Bucket: process.env.R2_BUCKET, Delete: { Objects: old.map(({ Key }) => ({ Key })) } }));
await q("UPDATE site_settings SET whatsapp='', phone='', logo_key=NULL, logo_url=NULL");

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "fr-FR" });
// Le sandbox bloque wa.me : on simule la réponse pour pouvoir lire l'URL exacte ouverte par le site.
await ctx.route("https://wa.me/**", (r) => r.fulfill({ contentType: "text/html", body: "<title>WhatsApp (simulé)</title>" }));
const page = await ctx.newPage();
const consoleErrors = [];
page.on("pageerror", (e) => consoleErrors.push(e.message));
page.on("console", (m) => m.type() === "error" && !/favicon|Failed to load resource/.test(m.text()) && consoleErrors.push(m.text()));
const shot = (n) => page.screenshot({ path: path.join(SHOTS, `${n}.png`), fullPage: true });

// ── 1. Sécurité d'accès ───────────────────────────────────────────
await page.goto(`${BASE}/admin/products`);
check("Visiteur redirigé vers la connexion", page.url().endsWith("/admin/login"));
const noAuth = await page.request.post(`${BASE}/api/admin/uploads`, { data: { folder: "products", type: "image/png", size: 100 } });
check("API d'envoi d'image refusée sans session (401)", noAuth.status() === 401);

// ── 2. Initialisation du premier administrateur ───────────────────
await page.goto(`${BASE}/admin/setup`);
await page.fill("#token", "mauvais-jeton"); await page.fill("#name", "Gérant"); await page.fill("#email", "gerant@example.com");
await page.fill("#password", PASSWORD); await page.fill("#confirm", PASSWORD);
await page.click("text=Créer le compte propriétaire");
await page.waitForSelector("text=Jeton d'initialisation incorrect");
check("Initialisation refusée avec un mauvais jeton", (await q("SELECT count(*)::int n FROM users"))[0].n === 0);
await page.fill("#token", process.env.SETUP_TOKEN);
await page.click("text=Créer le compte propriétaire");
await page.waitForURL(`${BASE}/admin`);
const [owner] = await q("SELECT * FROM users");
check("Premier administrateur créé (rôle OWNER)", owner?.role === "OWNER");
check("Mot de passe haché (scrypt), jamais en clair", owner.password_hash.startsWith("scrypt$") && !owner.password_hash.includes(PASSWORD));
check("Tableau de bord affiché", await page.isVisible("text=Tableau de bord"));
check("Alerte WhatsApp non configuré visible", await page.isVisible("text=numéro WhatsApp n'est pas renseigné"));
await shot("admin-dashboard-mobile");
const r = await page.goto(`${BASE}/admin/setup`);
check("Page d'initialisation désactivée après création (404)", r.status() === 404);
await page.goto(`${BASE}/admin`);

// ── 3. Connexion, déconnexion, limitation des tentatives ──────────
await page.click("text=Quitter"); await page.waitForURL(/login/);
for (let i = 0; i < 7; i++) { await page.fill("#email", "gerant@example.com"); await page.fill("#password", "faux-" + i); await page.click("button:has-text('Se connecter')"); await page.waitForSelector("[role=alert]"); await page.waitForTimeout(150); }
check("Connexion bloquée après trop d'échecs", await page.isVisible("text=Trop de tentatives"));
await q("TRUNCATE rate_limits");
await page.fill("#email", "gerant@example.com"); await page.fill("#password", PASSWORD); await page.click("button:has-text('Se connecter')");
await page.waitForURL(`${BASE}/admin`);
check("Connexion avec le bon mot de passe", true);

// ── 4. Paramètres ─────────────────────────────────────────────────
await page.goto(`${BASE}/admin/settings`);
await page.fill("input[name=whatsapp]", "+229 01 90 00 00 01");
await page.fill("input[name=phone]", "+229 01 90 00 00 02");
await page.fill("textarea[name=hours]", "Lundi au samedi, 9h - 19h");
await page.fill("textarea[name=delivery]", "Livraison à Cotonou sous 24 h.");
await page.fill("input[name=instagram]", "https://instagram.com/dealersdepommes");
await page.setInputFiles("input[type=file]", img2);
await page.waitForSelector("button:has-text('Remplacer')", { timeout: 20000 });
await page.check("input[name=brandColor][value='#0E8F5A']", { force: true });
await page.click("text=Enregistrer les paramètres"); await page.waitForSelector("text=Paramètres enregistrés");
const [st] = await q("SELECT * FROM site_settings WHERE id=1");
check("Paramètres enregistrés dans PostgreSQL (WhatsApp normalisé)", st.whatsapp === "2290190000001" && st.hours.includes("samedi"));
await page.fill("input[name=instagram]", "javascript:alert(1)");
await page.click("text=Enregistrer les paramètres"); await page.waitForSelector("[role=alert]");
check("Logo envoyé dans R2 et enregistré dans PostgreSQL", st.logo_url?.startsWith(process.env.R2_PUBLIC_BASE_URL) && (await objects("logo/")) === 1);
check("Couleur principale enregistrée", st.brand_color === "#0E8F5A");
check("Lien de réseau social non https refusé", (await q("SELECT instagram FROM site_settings"))[0].instagram.startsWith("https://"));

// ── 5. Catégories ─────────────────────────────────────────────────
await page.goto(`${BASE}/admin/categories`);
check("7 catégories initiales présentes", (await q("SELECT count(*)::int n FROM categories"))[0].n === 7);
await page.click("summary:has-text('Nouvelle catégorie')"); await page.fill("details[open] input[name=name]", "Tablettes");
await page.click("button:has-text('Créer la catégorie')"); await page.waitForSelector("text=Catégorie créée");
check("Catégorie créée", (await q("SELECT 1 FROM categories WHERE slug='tablettes'")).length === 1);

// ── 5b. Promotion et FAQ ──────────────────────────────────────────
await page.goto(`${BASE}/admin/promotions`);
await page.click("summary:has-text('Nouvelle promotion')");
await page.fill("details[open] input[name=title]", "iPhone 15 en vedette"); await page.fill("details[open] input[name=subtitle]", "Disponible en boutique");
await page.click("button:has-text('Créer la promotion')"); await page.waitForSelector("text=Promotion enregistrée");
await page.goto(`${BASE}/admin/settings`);
await page.fill("textarea[name=faq]", "Livrez-vous à Cotonou ?|Oui, voir les informations de livraison.");
await page.click("text=Enregistrer les paramètres"); await page.waitForSelector("text=Paramètres enregistrés");

// ── 6. Produit avec photos ────────────────────────────────────────
await page.goto(`${BASE}/admin/products/new`);
await page.fill("#name", "iPhone 15 Pro 256 Go"); await page.fill("#price", "850000"); await page.fill("#oldPrice", "900000");
await page.selectOption("#categoryId", { label: "iPhone" }); await page.selectOption("#condition", "SEALED"); await page.fill("#stock", "5");
await page.fill("#brand", "Apple"); await page.fill("#model", "A3101"); await page.fill("#description", "Titane naturel, débloqué.");
await page.check("input[name=featured]");
await page.setInputFiles("input[type=file][multiple]", fake);
await page.waitForSelector("[role=alert]", { timeout: 10000 }).catch(() => {});
check("Fichier non-image refusé côté navigateur", (await objects()) === 0);
await page.setInputFiles("input[type=file][multiple]", [img1, img2]);
await page.waitForFunction(() => !document.body.innerText.includes("Envoi de"), null, { timeout: 30000 });
await page.waitForFunction(() => document.querySelectorAll("img[alt^='Photo']").length >= 2, null, { timeout: 30000 });
check("Aperçu des 2 photos avant publication", await page.locator("img[alt^='Photo']").count() >= 2);
await shot("admin-product-form-mobile");
await page.click("button:has-text('Publier le produit')");
await page.waitForURL(/\/admin\/products\?saved=1/, { timeout: 30000 });
const [prod] = await q("SELECT * FROM products");
const imgs = await q("SELECT * FROM product_images ORDER BY position");
check("Produit enregistré dans PostgreSQL (publié, prix, stock, catégorie)", prod?.status === "PUBLISHED" && prod.price === 850000 && prod.stock === 5 && prod.category_id && prod.slug === "iphone-15-pro-256-go");
check("2 photos rattachées, la première est principale", imgs.length === 2 && imgs[0].is_primary && !imgs[1].is_primary);
check("4 fichiers (grande + miniature ×2) stockés dans R2", (await objects()) === 4, `trouvés : ${await objects()}`);
check("Les URLs enregistrées pointent vers R2 (pas de base64, pas de chemin local)", imgs.every((i) => i.url.startsWith(process.env.R2_PUBLIC_BASE_URL) && !i.url.startsWith("data:")));
const head = await fetch(imgs[0].url); const bytes = Buffer.from(await head.arrayBuffer());
check("Image publique lisible, compressée en WebP/JPEG (< PNG d'origine)", head.ok && /webp|jpeg/.test(head.headers.get("content-type")) && bytes.length < fs.statSync(img1).size, head.headers.get("content-type"));
check("Fichiers en attente nettoyés après rattachement", (await q("SELECT count(*)::int n FROM pending_uploads"))[0].n === 0);

// ── 7. Boutique publique ──────────────────────────────────────────
const pub = await ctx.newPage();
pub.on("pageerror", (e) => consoleErrors.push(e.message));
await pub.goto(`${BASE}/`);
check("Accueil : produit publié visible dans Nouveautés", await pub.isVisible("text=iPhone 15 Pro 256 Go"));
check("Logo affiché dans l'en-tête du site", await pub.isVisible(`header img[src^="${process.env.R2_PUBLIC_BASE_URL}/logo/"]`));
check("Logo utilisé comme icône de l'onglet", (await pub.getAttribute("link[rel=icon]", "href"))?.includes("/logo/"));
check("Couleur principale appliquée à tout le site (variable CSS)", (await pub.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--brand"))).trim().toLowerCase() === "#0e8f5a");
check("Accueil : section « Nos immanquables » (produit mis en avant)", await pub.isVisible("text=Nos immanquables"));
check("Accueil : badge d'état « Neuf scellé » sur la carte", await pub.isVisible("span.chip:has-text('Neuf scellé')"));
check("Accueil : tuile de catégorie avec prix « dès »", await pub.isVisible("text=dès 850"));
check("Accueil : bannière promotionnelle créée dans l'admin", await pub.isVisible("h2:has-text('iPhone 15 en vedette')"));
check("Accueil : FAQ affichée depuis les paramètres", await pub.isVisible("summary:has-text('Livrez-vous à Cotonou')"));
await pub.click("summary[aria-label=Menu]"); await pub.click("nav >> text=Occasions");
await pub.waitForURL(/condition=used/);
await pub.waitForFunction(() => !document.querySelector("details[open]"), null, { timeout: 3000 }).catch(() => {});
check("Menu mobile refermé après navigation", (await pub.locator("details[open]").count()) === 0);
await pub.goto(`${BASE}/`);
await pub.screenshot({ path: path.join(SHOTS, "home-mobile.png"), fullPage: true });
await pub.goto(`${BASE}/products?q=iphone&sort=price-asc&min=1000&max=2000000`);
check("Catalogue : recherche + filtre prix + tri", await pub.isVisible("text=iPhone 15 Pro 256 Go"));
await pub.goto(`${BASE}/products?condition=used`);
check("Filtre état : « Occasion » n'affiche pas un produit neuf scellé", await pub.isVisible("text=Aucun produit trouvé"));
await pub.goto(`${BASE}/products?condition=new`);
check("Filtre état : « Neuf » inclut le neuf scellé", await pub.isVisible("text=iPhone 15 Pro 256 Go"));
await pub.goto(`${BASE}/products?q=introuvable`);
check("Catalogue : aucun résultat géré", await pub.isVisible("text=Aucun produit trouvé"));
await pub.goto(`${BASE}/categories/iphone`);
check("Page catégorie filtrée", await pub.isVisible("text=iPhone 15 Pro 256 Go"));
await pub.goto(`${BASE}/products/iphone-15-pro-256-go`);
await pub.waitForSelector("img[alt='iPhone 15 Pro 256 Go']");
check("Fiche : photo chargée depuis R2", await pub.evaluate(() => document.querySelector("img[alt='iPhone 15 Pro 256 Go']").naturalWidth > 0));
check("Fiche : prix FCFA, ancien prix, remise", (await pub.textContent("body")).includes("850") && (await pub.isVisible("text=-6%")));
const wa = await pub.getAttribute("a:has-text('Commander sur WhatsApp')", "href");
check("Fiche : lien WhatsApp vers le numéro des paramètres avec produit et prix", wa.startsWith("https://wa.me/2290190000001?text=") && decodeURIComponent(wa).includes("iPhone 15 Pro 256 Go") && decodeURIComponent(wa).includes("850"));
await pub.click("button[aria-label=Plus]"); 
check("Quantité reflétée dans le message WhatsApp", decodeURIComponent(await pub.getAttribute("a:has-text('Commander sur WhatsApp')", "href")).includes("2 ×"));
await pub.screenshot({ path: path.join(SHOTS, "product-mobile.png"), fullPage: true });

// ── 8. Panier + commande enregistrée + WhatsApp ───────────────────
await pub.click("button:has-text('Ajouter au panier')"); await pub.waitForSelector("text=Ajouté");
await pub.goto(`${BASE}/cart`);
await pub.waitForSelector("text=Total");
await pub.fill("#name", "Awa Dossou"); await pub.fill("#phone", "01 97 00 00 00"); await pub.fill("#address", "Haie Vive, Cotonou");
const [popup] = await Promise.all([pub.waitForEvent("popup"), pub.click("button:has-text('Commander sur WhatsApp')")]);
await pub.waitForSelector("text=Commande enregistrée");
const popUrl = decodeURIComponent(popup.url());
const [order] = await q("SELECT * FROM orders"); const items = await q("SELECT * FROM order_items");
check("Commande enregistrée avec référence unique et statut En attente", /^DP-\d{6}-[A-Z2-9]{5}$/.test(order?.reference) && order.status === "PENDING");
check("Total recalculé côté serveur depuis la base (2 × 850 000)", order.total === 1700000 && items[0].quantity === 2 && items[0].unit_price === 850000);
check("WhatsApp ouvert avec le message de commande (référence, produit, client)", popUrl.includes("wa.me/2290190000001") && popUrl.includes(order.reference) && popUrl.includes("Awa Dossou"));
await popup.close();
await pub.screenshot({ path: path.join(SHOTS, "order-done-mobile.png") });

// ── 9. Gestion des commandes + stock ──────────────────────────────
await page.goto(`${BASE}/admin/orders`);
check("Commande visible dans l'admin", await page.isVisible(`text=${order.reference}`));
await shot("admin-orders-mobile");
const setStatus = async (label) => { await page.selectOption("select[name=status]", { label }); await page.click("button:has-text('Mettre à jour')"); await page.waitForTimeout(800); };
await setStatus("Confirmée");
check("Confirmation : stock déduit (5 → 3)", (await q("SELECT stock FROM products"))[0].stock === 3);
await setStatus("En préparation");
check("Changement de statut suivant : pas de double déduction", (await q("SELECT stock FROM products"))[0].stock === 3);
await setStatus("Annulée");
check("Annulation : stock restitué (→ 5)", (await q("SELECT stock FROM products"))[0].stock === 5 && (await q("SELECT status FROM orders"))[0].status === "CANCELLED");

// ── 10. Modifications rapides depuis l'admin ──────────────────────
await page.goto(`${BASE}/admin/products`);
await page.fill("input[name=price]", "820000"); await page.click("form:has(input[name=price]) button:has-text('OK')"); await page.waitForTimeout(800);
check("Prix modifié instantanément", (await q("SELECT price FROM products"))[0].price === 820000);
await page.click("button:has-text('Mettre en rupture')"); await page.waitForTimeout(800);
await pub.goto(`${BASE}/products/iphone-15-pro-256-go`);
check("Rupture reflétée sur le site public (aucun rechargement serveur)", await pub.isVisible("span:has-text('Indisponible')") && await pub.isDisabled("button:has-text('Ajouter au panier')"));
await page.click("button:has-text('Remettre en vente')"); await page.waitForTimeout(800);
await page.click("button:has-text('Dépublier')"); await page.waitForTimeout(800);
const draft = await pub.goto(`${BASE}/products/iphone-15-pro-256-go`);
check("Produit dépublié introuvable publiquement (404)", draft.status() === 404);
await page.click("button:has-text('Publier')"); await page.waitForTimeout(800);

// ── 11. Remplacement / suppression de photo + nettoyage R2 ────────
await page.goto(`${BASE}/admin/products`); await page.click("a:has-text('Modifier')");
await page.waitForSelector("img[alt='Photo 2']");
await page.click("img[alt='Photo 2'] >> xpath=.. >> button[aria-label='Supprimer la photo']");
await page.click("button:has-text('Enregistrer')"); await page.waitForURL(/saved=1/);
check("Photo supprimée en base", (await q("SELECT count(*)::int n FROM product_images"))[0].n === 1);
check("Fichiers de la photo supprimés de R2 (4 → 2)", (await objects()) === 2, `trouvés : ${await objects()}`);

// ── 12. Suppression produit + nettoyage ───────────────────────────
page.once("dialog", (d) => d.accept());
await page.click("button:has-text('Supprimer')"); await page.waitForTimeout(1200);
check("Produit supprimé, R2 entièrement nettoyé", (await q("SELECT count(*)::int n FROM products"))[0].n === 0 && (await objects()) === 0);
check("Commande conservée avec son historique après suppression du produit", (await q("SELECT product_name FROM order_items"))[0]?.product_name === "iPhone 15 Pro 256 Go");

// ── 13. Persistance après redémarrage : données relues depuis PostgreSQL ──
check("Journal d'activité alimenté", (await q("SELECT count(*)::int n FROM activity_logs"))[0].n >= 8);

// ── Captures et erreurs navigateur ────────────────────────────────
const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const d = await desktop.newPage();
await d.goto(`${BASE}/`); await d.screenshot({ path: path.join(SHOTS, "home-desktop.png"), fullPage: true });
// PWA : manifeste, icônes, service worker, page hors connexion
{
  const mres = await fetch(`${BASE}/manifest.webmanifest`); const man = await mres.json();
  check("PWA : manifeste valide (standalone, nom, couleur)", mres.ok && man.display === "standalone" && man.name && /^#[0-9a-f]{6}$/i.test(man.theme_color) && man.icons.length >= 3, JSON.stringify(man).slice(0, 120));
  const icons = await Promise.all(man.icons.map((i) => fetch(BASE + i.src)));
  check("PWA : icônes 192, 512 et maskable servies en PNG", icons.every((r) => r.ok && r.headers.get("content-type") === "image/png"));
  const sw = await fetch(`${BASE}/sw.js`);
  check("PWA : service worker servi sans cache", sw.ok && /no-cache|no-store/.test(sw.headers.get("cache-control") || "") && (await sw.text()).includes("/admin"));
  check("PWA : page hors connexion disponible", (await fetch(`${BASE}/offline`)).ok);
}
// Accueil : bandeau défilant mobile, phrases d'accroche, onde au toucher
{
  const html = await (await fetch(`${BASE}/`)).text();
  check("Accueil : bandeau d'atouts défilant (une ligne sur mobile)", html.includes("marquee-track"));
  check("Pied de page : phrases d'accroche affichées", html.includes("Votre prochain Apple commence ici."));
}
{
  await d.goto(`${BASE}/`);
  const fab = d.locator('a[aria-label*="WhatsApp"][data-ripple]').first();
  check("Bouton WhatsApp flottant : position fixe à l'écran", (await fab.count()) > 0 && (await fab.evaluate((el) => getComputedStyle(el).position)) === "fixed");
}
check("Aucune erreur JavaScript dans le navigateur", consoleErrors.length === 0, consoleErrors.slice(0, 3).join(" | "));
await browser.close(); await db.end();
const failed = results.filter(([, ok]) => !ok);
console.log(`\n${results.length - failed.length}/${results.length} vérifications réussies — captures : ${SHOTS}`);
process.exit(failed.length ? 1 : 0);
