# DEALERS DE POMMES — Boutique en ligne

Boutique e-commerce complète (Cotonou, Bénin) : site public, espace administrateur utilisable depuis un téléphone, commandes via WhatsApp. Pas d'agrégateur de paiement dans cette version.

**Stack** : Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Prisma 7 + PostgreSQL · Zod · Supabase (PostgreSQL + Storage) ou Cloudflare R2, via l'API S3.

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
| `DATABASE_URL` | PostgreSQL utilisé par le site (Supabase : pooler transaction, port 6543) |
| `DIRECT_URL` | Facultatif : PostgreSQL pour les migrations (Supabase : session pooler, port 5432). Par défaut = `DATABASE_URL` |
| `APP_URL` | URL publique, sans `/` final. Facultatif sur Vercel |
| `STORAGE_ENDPOINT`, `STORAGE_REGION` | Point d'accès S3 et région (Supabase Storage ; R2 : région `auto`) |
| `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY` | Clés d'accès S3 (lecture + écriture) — **serveur uniquement** |
| `STORAGE_BUCKET` | Nom du bucket (public) |
| `STORAGE_PUBLIC_BASE_URL` | Début de l'URL publique des photos |
| `R2_*` | Anciens noms, toujours acceptés (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, …) |
| `SETUP_TOKEN` | Jeton (24+ caractères) pour créer le premier admin ; à retirer ensuite |
| `NOINDEX` | `1` : bloque Google ; `0` : autorise. Par défaut bloqué sur `*.vercel.app` |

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

## Déploiement : Vercel + Supabase (présentation, puis mise en production)

Le site tourne sur **Vercel** (hébergement) ; la base **PostgreSQL** et les **photos** sont chez **Supabase**. Tout passe par des variables d'environnement : après l'accord du propriétaire, on peut migrer vers n'importe quel hébergeur (VPS, Railway, Render…) ou garder cette configuration, sans modifier le code.

### 1. Supabase (≈ 10 min)
1. Créer un projet sur supabase.com. **Région : Paris (eu-west-3)** : la plus proche du Bénin, et celle configurée dans `vercel.json` (`cdg1`). Noter le mot de passe de la base.
2. **Base** : *Connect* → onglet *ORM* → *Prisma* : copier les deux URL.
   - `DATABASE_URL` = URL « transaction pooler » (port 6543, finie par `?pgbouncer=true`)
   - `DIRECT_URL` = URL « session pooler » (port 5432)
3. **Photos** : *Storage* → *New bucket* → nom `dealers-de-pommes`, cocher **Public bucket**. Puis *Storage → Settings → S3 Connection* : créer une clé d'accès (`STORAGE_ACCESS_KEY_ID` / `STORAGE_SECRET_ACCESS_KEY`), noter l'endpoint et la région.
4. Les tables sont créées automatiquement au premier déploiement (`prisma migrate deploy`). La sécurité RLS est activée par la migration `supabase_rls` : la clé publique « anon » de Supabase ne donne accès à aucune donnée. Ne jamais exposer la clé `service_role`.

### 2. Vercel (≈ 5 min)
1. Importer le projet (GitHub, ou `npx vercel` depuis le dossier). Framework : Next.js (détecté ; `vercel.json` fournit déjà la commande de build `npm run vercel-build` et la région).
2. *Settings → Environment Variables* : renseigner les variables du fichier `.env.example` (`DATABASE_URL`, `DIRECT_URL`, `STORAGE_*`, `SETUP_TOKEN`). `APP_URL` peut rester vide : le domaine `*.vercel.app` est détecté.
3. Déployer. Le build applique les migrations, crée les 7 catégories Apple et la ligne de paramètres, puis compile. Aucun produit fictif.
4. Ouvrir `https://VOTRE-SITE.vercel.app/api/health` → doit répondre `"healthy": true`.
5. Ouvrir `/admin/setup`, créer l'administrateur avec `SETUP_TOKEN`, puis **supprimer `SETUP_TOKEN`** dans Vercel et redéployer.
6. Dans *Paramètres* : numéro WhatsApp, logo, adresse, horaires, liens. Ajouter des produits avec photos.

Pendant la présentation, le site est **marqué « noindex »** (Google ne l'indexe pas) tant qu'il est sur `*.vercel.app`.

### 3. Après l'autorisation du propriétaire
- **Garder Vercel + Supabase** : ajouter le domaine dans *Vercel → Domains*, mettre `APP_URL=https://son-domaine.com`, redéployer. Le site devient indexable automatiquement. Passer Supabase et Vercel en offre payante si le trafic le demande (les projets Supabase gratuits sont mis en pause après une semaine sans activité).
- **Changer d'hébergeur** : le projet est un Next.js standard (`npm ci && npm run build && npm run start`). Reprendre les mêmes variables d'environnement ; la base peut rester chez Supabase ou être déplacée avec `pg_dump` / `pg_restore` (voir *Sauvegardes*). Les photos restent accessibles par leurs URL ; pour les déplacer (Cloudflare R2, autre Supabase…), copier le bucket, puis changer `STORAGE_*` et mettre à jour les colonnes `url` / `thumb_url` / `image_url` / `logo_url`.

### Autres hébergements (sans Vercel)
**Hébergement Node** (VPS, Railway, Render…) :
```bash
npm ci && npm run build
npm run db:migrate && npm run db:seed
npm run start               # port 3000, derrière HTTPS (Caddy, Nginx…)
```
**Cloudflare R2** à la place de Supabase Storage : bucket public + jeton « Object Read & Write » + règle CORS de `docs/r2-cors.json`, puis `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_BASE_URL` (les variables `STORAGE_*` ont priorité si les deux existent).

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
