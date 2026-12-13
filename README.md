# Lokalo — location de matériel entre particuliers en Belgique

Plateforme complète pour louer le matériel de ses voisins (bricolage, jardin, fête,
déménagement…) ou mettre le sien en location. Site en FR / NL / EN, pensé d'abord pour
le téléphone.

Un seul Worker Cloudflare sert l'API (`src/`) et le site (`public/`), avec une base D1
et un espace R2 pour les photos.

## Ce que la plateforme fait

**Pour la personne qui loue**
- Recherche par mot, catégorie, province, commune ou code postal, dates, prix maximum,
  promo, réservation directe ; tri (récents, prix, mieux notés, plus consultés).
- Trois affichages au choix, mémorisés : grandes vignettes, petites vignettes (plus
  d'objets à l'écran) ou liste.
- Fiche objet : photos en plein écran, calendrier sur deux mois, prix total détaillé
  (promo, remise longue durée, frais de service, caution), boutons « Aujourd'hui » /
  « Demain » pour la dernière minute, objets similaires, partage.
- Favoris (le cœur), panier de location : plusieurs objets, un mot pour chaque
  propriétaire, toutes les demandes envoyées d'un coup.
- Bons plans : objets libres aujourd'hui ou demain et moins chers.

**Pour la personne qui prête**
- Annonce : catégorie illustrée, prix par jour (0 = prêt gratuit), caution, durée
  minimum, remise dès 3 et dès 7 jours, réservation directe ou sur demande, dernière
  minute acceptée ou non, jusqu'à 8 photos.
- Calendrier : toucher un jour pour le bloquer ; les jours réservés se bloquent seuls.
- Promotions : sur une période ; automatique la veille si l'objet est libre ; ou en un
  clic depuis l'espace perso (−10/−20/−30 %) quand l'objet est libre demain et que
  personne ne l'a réservé.
- Revenus : terminés, à venir, par mois, détail par location.

**Pour tout le monde**
- En-tête avec cloche des notifications, panier et menu du compte (photo de profil).
  Au téléphone, barre d'onglets en bas : Accueil, Explorer, Proposer, Messages, Compte.
- Espace perso : vue d'ensemble, annonces, demandes reçues, locations, messages
  (boîte de réception), favoris, revenus, paramètres (photo, profil, langue, e-mails,
  mot de passe, suppression du compte).
- Messagerie par réservation, suivi en 3 étapes, avis croisés après la location.
- Coordonnées (téléphone, e-mail) visibles seulement une fois la réservation confirmée.
- Mot de passe oublié par e-mail, page d'aide et questions fréquentes.

## Frais de service (commission)

Le propriétaire reçoit le prix qu'il fixe. Les frais (7 % prévus) s'ajoutent au total
payé par la personne qui loue. Ils sont réglés par `FEE_PERCENT` dans `wrangler.toml`,
**à 0 tant que le paiement en ligne n'existe pas** : sans paiement en ligne, Lokalo ne
peut pas encaisser ces frais. Le jour où Stripe est branché, passer à `"7"`.

## E-mails

Nouvelle demande, réponse, annulation, message, avis, mot de passe oublié : envoyés via
Resend si une clé est présente. Renseigner `EMAIL_FROM` (ex. `Lokalo <bonjour@ton-domaine.be>`)
et `PUBLIC_ORIGIN` (ex. `https://lokalo.be`) dans `wrangler.toml`, puis :
```
npx wrangler secret put RESEND_API_KEY
```
Sans clé, tout fonctionne, les notifications restent visibles dans la cloche.

## Tester en local

```
npm install
```
```
npm run db:local
```
```
npm run dev
```
Puis ouvrir http://localhost:8787. Test complet (65 vérifications, crée des données de
démonstration), dans un second terminal :
```
node scripts/smoke.mjs
```

## Mise en ligne (une commande par bloc)

```
npx wrangler d1 create lokalo
```
Copier le `database_id` affiché dans `wrangler.toml`, puis :
```
npx wrangler r2 bucket create lokalo-photos
```
```
npm run db:remote
```
```
npm run deploy
```
Le site est alors en ligne sur `https://lokalo.<ton-compte>.workers.dev`. Pour un nom de
domaine à toi, ajoute-le dans Cloudflare → Workers → lokalo → Domaines.

Après une mise à jour qui ajoute une migration (dossier `migrations/`), relancer
`npm run db:remote` avant `npm run deploy`.

## Pour aller plus loin

- Paiement en ligne et caution bloquée : Stripe Connect (Bancontact inclus), puis
  `FEE_PERCENT = "7"`.
- Recherche par distance (« à moins de 10 km ») avec les coordonnées des communes.
- Conditions générales, vie privée (RGPD) et assurance : à faire valider avant
  l'ouverture au public.
