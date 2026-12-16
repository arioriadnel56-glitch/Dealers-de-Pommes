# DEALERS DE POMMES — Boutique en ligne

Boutique e-commerce complète (Cotonou, Bénin) : site public, espace administrateur utilisable depuis un téléphone, commandes via WhatsApp. Pas d'agrégateur de paiement dans cette version.

**Stack** : Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Prisma 7 + PostgreSQL · Zod · Cloudflare R2 (API S3).

## Fonctionnalités

**Boutique 100 % Apple** (iPhone, iPad, MacBook, iMac, AirPods, Apple Watch, accessoires), état de chaque produit : Neuf scellé / Neuf / Occasion.

**Site public** : barre d'infos + WhatsApp, bannières promotionnelles (3 maximum, gérées dans *Promotions*), bandeau d'avantages, « Choisissez votre univers » (prix « dès »), immanquables, neuf ou occasion, derniers arrivages avec onglets, boutique et itinéraire, FAQ (toutes modifiables dans *Paramètres*), bouton WhatsApp flottant, catalogue (recherche, catégorie, état, prix min/max, tri, pagination), fiches produit (galerie, disponibilité réelle, WhatsApp, similaires), catégories, contact, panier. Rien n'est affiché si la base est vide : aucune donnée fictive.

**Administration** (`/admin`) : tableau de bord, produits (ajout, modification, suppression, publication, prix, rupture, mise en avant, plusieurs photos, photo principale, ordre), catégories (image, ordre), commandes (6 statuts, stock géré automatiquement), promotions (dates ; jusqu'à 6 bannières paysage qui défilent sur l'accueil), paramètres (nom, logo à fond transparent, couleur principale parmi 6 préréglages, WhatsApp, téléphone, adresse, horaires, livraison, liens TikTok, Instagram, Facebook et YouTube affichés en icônes dans le pied de page uniquement s'ils sont renseignés, avantages), changement de mot de passe.

**Commande** : bouton WhatsApp direct sur la fiche (produit + quantité + prix), ou panier → commande enregistrée (référence `DP-AAMMJJ-XXXXX`, statut « En attente », prix recalculés côté serveur) → ouverture de WhatsApp avec le message prérempli. Le numéro est réglé dans *Paramètres* ; sans numéro, la commande est désactivée.

## Architecture

```
src/app/(shop)/…        pages publiques (rendu serveur, lecture PostgreSQL)
src/app/admin/login|setup   connexion et initialisation du premier admin
src/app/admin/(panel)/…     pages admin (layout protégé par requireAdmin) + actions.ts (toutes les écritures)
src/app/api/admin/uploads   URL de téléversement R2 signée (admin connecté uniquement)
src/app/api/health          état PostgreSQL / R2
src/lib/                    db, auth (sessions), r2, validation (Zod), rate-limit, shop (requêtes)
prisma/                     schema.prisma, migrations/, seed.mjs
scripts/                    create-admin, check-services, backup
tests/e2e.mjs               test de bout en bout (navigateur + PostgreSQL + S3)
```

### Photos (Cloudflare R2)
1. Le navigateur compresse la photo (WebP, 1600 px + miniature 480 px).
2. Il demande une URL de téléversement signée (valable 5 min, liée au type et à la taille exacte).
3. Il envoie le fichier **directement à R2** ; aucune clé secrète n'atteint le navigateur.
4. À l'enregistrement du produit, le serveur relit les premiers octets du fichier dans R2 (contrôle du vrai format) puis enregistre l'URL dans PostgreSQL.
5. Retirer une photo, remplacer une image ou supprimer un produit supprime aussi les fichiers dans R2. Les fichiers envoyés mais jamais rattachés sont purgés (`cleanupOrphans`).

### Sécurité
Sessions en base (jeton aléatoire, seul son hachage SHA-256 est stocké, cookie HttpOnly/SameSite/Secure) · mots de passe scrypt · `requireAdmin()` dans le layout admin **et** dans chaque action · validation Zod côté serveur · Prisma (requêtes paramétrées) · limitation des tentatives de connexion, d'initialisation, de commande et d'envoi (compteurs en base, valables avec plusieurs instances) · en-têtes de sécurité · aucun mot de passe codé en dur · prix de commande jamais lus depuis le navigateur.

## Schéma de la base
Migrations : `20261214000000_init`, `20261215000000_apple_store` (état du produit, slogan, FAQ). Tables : `users`, `sessions`, `categories`, `products`, `product_images`, `orders`, `order_items`, `site_settings` (ligne unique), `promotions`, `activity_logs`, `rate_limits`, `pending_uploads`. Définition : `prisma/schema.prisma` ; SQL appliqué : `prisma/migrations/20261214000000_init/migration.sql`.

## Variables d'environnement (`.env.example`)
| Variable | Rôle |
|---|---|
| `DATABASE_URL` | Connexion PostgreSQL (`?sslmode=require` chez la plupart des hébergeurs) |
| `APP_URL` | URL publique du site, sans `/` final |
| `R2_ACCOUNT_ID` | Identifiant de compte Cloudflare |
| `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | Jeton API R2 (lecture + écriture sur le bucket) — **serveur uniquement** |
| `R2_BUCKET` | Nom du bucket |
| `R2_PUBLIC_BASE_URL` | Domaine public du bucket (domaine personnalisé conseillé, ou `https://pub-xxx.r2.dev`) |
| `R2_ENDPOINT` | Facultatif, serveur compatible S3 en local |
| `SETUP_TOKEN` | Jeton (24+ caractères) pour créer le premier admin ; à retirer ensuite |

Ne jamais commiter `.env` (déjà dans `.gitignore`).

## Mise en route locale
```bash
npm install
cp .env.example .env          # puis remplir
npm run db:migrate            # applique les migrations
npm run db:seed               # catégories initiales + ligne de paramètres (aucun produit)
npm run check                 # vérifie PostgreSQL et R2
npm run dev
```
Premier administrateur : ouvrir `/admin/setup` avec `SETUP_TOKEN`, **ou** `npm run admin:create -- --email vous@exemple.com --name "Votre nom"` (mot de passe saisi en masqué). La page `/admin/setup` disparaît (404) dès qu'un compte existe.

## Déploiement
### 1. Cloudflare R2
Créer un bucket → activer l'accès public (domaine personnalisé ou domaine `r2.dev`) → créer un jeton API « Object Read & Write » limité au bucket → appliquer la règle CORS de `docs/r2-cors.json` (remplacer l'origine par votre domaine) : sans elle, le navigateur ne peut pas envoyer les photos.

### 2. PostgreSQL
Tout PostgreSQL 14+ persistant convient (Neon, Supabase, Railway, VPS…). Récupérer l'URL de connexion.

### 3a. Hébergement Node (VPS, Railway, Render…)
```bash
npm ci && npm run build
npm run db:migrate && npm run db:seed
npm run start               # port 3000, derrière HTTPS (Caddy, Nginx…)
```
### 3b. Vercel + Neon
Guide pas à pas : `docs/DEPLOIEMENT-VERCEL-NEON.md`.

Importer le dépôt, renseigner les variables, commande de build : `npm run vercel-build` (génère le client, applique les migrations, initialise, compile).

### 4. Après le premier déploiement
`npm run check` · ouvrir `/api/health` (doit répondre `healthy: true`) · créer l'admin · renseigner *Paramètres* (WhatsApp !) · supprimer `SETUP_TOKEN`.

### Sauvegardes
`npm run backup` (pg_dump compressé, rotation 14 jours) ; à planifier chaque nuit via cron. Chez un hébergeur managé, activer aussi ses sauvegardes automatiques. Restauration : `pg_restore --clean --if-exists --no-owner --dbname="$DATABASE_URL" fichier.dump`. Les photos vivent dans R2 : activer la réplication ou des sauvegardes de bucket si nécessaire.

### Performance
Les lectures publiques (accueil, catalogue, fiches, catégories, paramètres) sont mises en cache 60 s et **invalidées instantanément** à chaque modification faite dans l'administration. Mesuré sur 3 000 produits : environ 10 ms par page pour un visiteur seul (`node tests/bench.mjs` pour mesurer chez vous ; jeu de données : `tests/bench-seed.sql`, à n'utiliser qu'en test). Les miniatures (480 px) servent au catalogue, la grande image (1600 px) à la fiche. Sur le domaine public du bucket R2, ajoutez une règle de cache Cloudflare (*Browser Cache TTL* d'un an) : les noms de fichiers sont uniques et ne changent jamais. Sur Vercel, le pool PostgreSQL est limité à 3 connexions par instance (`DB_POOL_MAX` pour l'ajuster) ; préférez une URL de connexion « poolée » de votre hébergeur.

### Logs
Journaux JSON sur la sortie standard (`order.created`, `auth.login_failed`, `r2.delete_failed`, erreurs…), à collecter via l'hébergeur.

## Tests
`npm run test:e2e` (application démarrée, Playwright installé) : 63 vérifications — accès protégés, initialisation, limitation des connexions, paramètres, catégories, produit avec photos (R2), catalogue, fiche, WhatsApp, panier, commande, stock, rupture, dépublication, suppression de photo et nettoyage R2.

## Application installable (PWA)

La boutique s'installe comme une application (Android/Chrome/Edge : bouton « Installer l'application » dans le pied de page ; iPhone : Safari → Partager → « Sur l'écran d'accueil »).

- Manifeste généré depuis les Paramètres : nom, slogan et couleur de la boutique (`/manifest.webmanifest`).
- Icônes générées automatiquement (couleur + initiales du nom) : `/pwa-icon/192`, `/512`, `/maskable`. Aucun fichier image dans le projet.
- Service worker `public/sw.js` : actif uniquement en production et en HTTPS. Il met en cache les fichiers statiques et affiche une page « hors connexion » sans réseau. Les pages, l'administration et l'API ne sont jamais mises en cache, donc prix et stock sont toujours à jour.
- Après une modification de `public/sw.js`, changez `VERSION` pour renouveler le cache.
