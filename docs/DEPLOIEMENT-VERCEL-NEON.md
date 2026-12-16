# Mise en ligne : Vercel + Neon (+ Cloudflare R2 pour les photos)

- **Vercel** : le site (Next.js).
- **Neon** : la base de données PostgreSQL.
- **Cloudflare R2** : les photos (Neon ne stocke que les données, pas les images).

> Vercel « Hobby » (gratuit) est réservé à un usage non commercial : parfait pour la présentation. Pour la vraie boutique, prévoyez le plan payant. Vérifiez les conditions et tarifs actuels sur chaque site.

## 1. Neon (base de données)

1. Créez un projet sur neon.tech. **Région : Europe** (AWS Francfort `eu-central-1` est le plus proche du Bénin).
2. Sur le tableau de bord, bouton **Connect**. Copiez **deux** adresses :
   - avec l'option **Connection pooling activée** (l'hôte contient `-pooler`) → ce sera `DATABASE_URL` (utilisée par le site) ;
   - avec l'option **désactivée** (hôte sans `-pooler`) → ce sera `DIRECT_URL` (utilisée pour créer les tables).
3. Gardez les adresses telles quelles (elles finissent par `?sslmode=require`). N'ajoutez aucune autre option.

## 2. Cloudflare R2 (photos)

1. Compte Cloudflare → **R2** → *Create bucket* (ex. `dealers-de-pommes`).
2. Rendez les images lisibles : onglet *Settings* du bucket → **Public access** (domaine `pub-xxxx.r2.dev`, suffisant pour la présentation) ou, mieux, un domaine personnalisé.
3. **CORS** : *Settings → CORS policy* → collez le contenu de `docs/r2-cors.json` en remplaçant l'origine par l'adresse de votre site Vercel (vous l'aurez à l'étape 3 ; vous pouvez revenir ici après).
4. R2 → **Manage API tokens** → *Create API token* avec le droit **Object Read & Write** limité à ce bucket. Notez *Access Key ID*, *Secret Access Key* (affichée une seule fois) et votre **Account ID**.

## 3. Vercel (le site)

1. Mettez le dossier dans un dépôt GitHub **privé** (le fichier `.env` n'est jamais envoyé).
2. vercel.com → *Add New → Project* → choisissez le dépôt. Laissez les commandes par défaut : Vercel utilise automatiquement le script `vercel-build`, qui crée les tables dans Neon puis compile.
3. Avant de déployer, ajoutez ces variables d'environnement :

| Variable | Valeur |
|---|---|
| `DATABASE_URL` | adresse Neon **avec** `-pooler` |
| `DIRECT_URL` | adresse Neon **sans** `-pooler` |
| `APP_URL` | adresse du site, ex. `https://dealers-de-pommes.vercel.app` (sans `/` final) |
| `R2_ACCOUNT_ID` | Account ID Cloudflare |
| `R2_ACCESS_KEY_ID` | Access Key ID |
| `R2_SECRET_ACCESS_KEY` | Secret Access Key |
| `R2_BUCKET` | nom du bucket |
| `R2_PUBLIC_BASE_URL` | `https://pub-xxxx.r2.dev` (ou votre domaine d'images), sans `/` final |
| `SETUP_TOKEN` | longue chaîne aléatoire (24 caractères minimum) |

4. Cliquez **Deploy**.
5. *Settings → Functions → Function Region* : choisissez **Frankfurt (fra1)**, la même région que Neon (sinon chaque page attend un aller-retour entre deux continents).
6. Si `APP_URL` n'était pas exact, corrigez puis **Redeploy**. Pensez aussi à mettre cette adresse dans le CORS de R2.

## 4. Premier démarrage

1. Ouvrez `https://VOTRE-SITE/admin/setup`, saisissez le `SETUP_TOKEN`, créez le compte administrateur. Supprimez ensuite la variable `SETUP_TOKEN` dans Vercel.
2. **Paramètres** : nom, logo, couleur, numéro WhatsApp avec indicatif (229…), adresse, horaires, liens TikTok/Instagram/Facebook.
3. Ajoutez catégories, produits avec photos, bannières (Promotions).
4. Test complet : produit avec photo → visible sur le site → commande de test → visible dans Admin → Commandes.

Contrôle facultatif depuis votre ordinateur : mettez les mêmes variables dans un `.env` local, puis `npm run check` (teste la base et le stockage).

## Bon à savoir

- **Neon gratuit** met la base en veille après quelques minutes sans visite : la première page après une pause peut prendre une à deux secondes de plus. Normal ; avant la présentation, ouvrez le site une fois pour la « réveiller ».
- **Sauvegardes** : Neon conserve un historique de restauration (durée selon le plan). Pour une copie à vous : `npm run backup` (nécessite `pg_dump`).
- **Changer d'hébergeur plus tard** : le projet n'est lié à aucun fournisseur (PostgreSQL + stockage compatible S3 + Node.js). Il suffit de copier les variables, ou de faire `pg_dump`/`pg_restore` vers une autre base.

## En cas de problème

- *Le déploiement échoue à l'étape des tables* : vérifiez que `DIRECT_URL` est l'adresse **sans** `-pooler` et qu'elle est complète.
- *Photos qui n'arrivent pas* : CORS du bucket avec l'adresse exacte du site ? `R2_PUBLIC_BASE_URL` ouvre-t-il une image de test ?
- *Erreur de connexion en production* : `DATABASE_URL` doit être l'adresse **avec** `-pooler`.
