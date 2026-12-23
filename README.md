# Yuniid — location de matériel entre particuliers en Belgique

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
  minute acceptée ou non. Création en trois étapes : l'objet, les photos, les disponibilités.
- Photos : jusqu'à 6, la première sert de couverture.
- Disponibilités : période de location (2, 3, 6 mois, 1 an, sans limite ou jusqu'à une
  date) ; après, l'objet n'est plus réservable. Calendrier sur un an : toucher un jour,
  puis un deuxième pour bloquer ou libérer toute une période ; les jours réservés se
  bloquent seuls.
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

Le propriétaire reçoit le prix qu'il fixe. Les frais (`FEE_PERCENT`, 7 %) s'ajoutent au
total payé par la personne qui loue, **seulement quand le paiement se fait en ligne**.
Un objet payé en main propre ne coûte rien : Yuniid ne pourrait pas encaisser ces frais.
Minimum : les frais couvrent toujours au moins 150 % des frais Stripe d'une carte européenne
(1,5 % + 0,25 €), soit 0,50 € pour une location de 5 € ; au-delà d'environ 8 €, les 7 % suffisent
(`minServiceFee` dans `src/util.js`).

## État des lieux en photos

Comme pour une trottinette partagée :
- le jour du retrait, la personne qui loue prend l'objet en photo (1 à 6), confirme qu'il est
  en parfait état de fonctionnement ou note les défauts déjà présents (« griffure côté droit ») ;
- elle ne peut confirmer le retour qu'après cet état des lieux ; le propriétaire est prévenu ;
- au retour, le propriétaire peut faire son propre état des lieux pour comparer (utile pour la caution) ;
- un état des lieux validé ne se modifie plus. Les photos sont privées (R2, `checks/…`) et servies
  uniquement aux deux personnes de la réservation.

## Paiement en ligne (Stripe, Bancontact et carte)

Fonctionnement :
- Le propriétaire active ses paiements en ligne depuis Mon espace → Cagnotte, comme sur Vinted :
  un formulaire dans Yuniid (nom, date de naissance, adresse, téléphone, IBAN vérifié par sa clé),
  sans compte Stripe à créer ni site à quitter. Yuniid crée pour lui un compte Stripe « contrôlé »
  (`controller` : pas de tableau de bord Stripe, Yuniid recueille les infos demandées par la loi).
  Si la vérification l'exige, Yuniid demande ensuite une photo recto verso de la carte d'identité,
  envoyée directement à Stripe (`/v1/files`). L'IBAN se modifie depuis la cagnotte.
- Dès que ses virements sont actifs, ses objets se paient en ligne. Avant, en main propre.
- Réservation confirmée → la personne qui loue a 24 h pour payer (3 h si la location
  commence aujourd'hui ou demain). Sans paiement, les dates se libèrent toutes seules.
- Les coordonnées s'affichent une fois le paiement reçu.
- Yuniid garde l'argent pendant la location, puis vire le prix dans la cagnotte du
  propriétaire le lendemain de la fin (tâche planifiée toutes les heures). Les frais restent à Yuniid.
- Annulation avant le virement : remboursement complet, frais compris.
- Cagnotte : les comptes Stripe sont ouverts sans virement automatique vers la banque
  (« manual payouts » ; les comptes plus anciens passent en manuel à la première visite).
  Les gains s'accumulent donc sur le compte Stripe du propriétaire, à son nom : Yuniid ne
  garde pas cet argent, ce qui évite d'avoir à être un établissement de paiement. Ensuite :
  - « Virer sur mon compte » envoie tout le disponible vers son IBAN (virement Stripe) ;
  - « Payer avec ma cagnotte » règle une location : Yuniid prélève le montant sur son compte
    Stripe (« account debit », possible pour les comptes connectés de l'Espace économique européen),
    puis la suite est la même qu'un paiement par carte. Annulation : l'argent revient dans la cagnotte.
  - Stripe limite la durée pendant laquelle un solde peut rester sans virement : au-delà, il
    le vire d'office. Vérifier la durée exacte pour la Belgique dans le tableau de bord Stripe.
- Caution : par défaut, elle se règle à la remise. Le propriétaire peut cocher
  « Bloquer la caution sur la carte du locataire » sur son annonce (virements actifs requis) :
  - après le paiement, la personne qui loue enregistre une carte chez Stripe (rien n'est
    débité ; sans carte avant l'échéance, la réservation est annulée et remboursée) ;
  - la veille de la location, le montant est bloqué sur la carte. Une autorisation carte
    dure 7 jours : pour une longue location, elle est renouvelée automatiquement ;
  - au retour, le propriétaire a 48 h pour libérer la caution ou en retenir une partie,
    avec une raison visible par l'autre personne. Le montant retenu lui est viré ;
    sans réponse, la caution est libérée toute seule ;
  - carte refusée : les deux sont prévenus, une autre carte peut être enregistrée, sinon
    la caution se règle à la remise.
  - Bancontact ne permet pas de bloquer un montant : la caution passe toujours par carte.

Mise en route (compte Stripe belge) :
1. Créer le compte sur stripe.com, activer **Connect** (plateforme / place de marché) et le moyen de
   paiement **Bancontact** (Paramètres → Moyens de paiement).
2. Commencer en mode test, avec les clés `sk_test_…`.
3. Dans Développeurs → Webhooks, ajouter l'adresse `https://<ton-site>/api/stripe/webhook`
   avec les événements `checkout.session.completed`,
   `checkout.session.async_payment_succeeded` et `account.updated`, en cochant
   « Écouter les événements des comptes connectés » pour `account.updated`.
4. Renseigner `PUBLIC_ORIGIN` dans `wrangler.toml`, puis enregistrer les deux secrets :
```
npx wrangler secret put STRIPE_SECRET_KEY
```
```
npx wrangler secret put STRIPE_WEBHOOK_SECRET
```
```
npm run db:remote
```
```
npm run deploy
```
Sans `STRIPE_SECRET_KEY`, le site fonctionne comme avant : tout se paie en main propre.

## Vérification d'identité (badge « Membre vérifié »)

**Yuniid est réservé aux majeurs (18 ans ou plus).** À l'inscription, date de naissance obligatoire et case
« Je certifie avoir 18 ans ou plus » ; moins de 18 ans → refusé (`underage`). Les membres inscrits avant cette règle
confirment leur date de naissance (page `/verification`, `PUT /api/me/birth`) avant de publier ou de louer.
L'admin montre l'âge (déclaré ou vérifié sur pièce d'identité) et filtre les âges manquants.

Avant de publier une annonce, de louer ou d'accepter une location, chaque membre vérifie son identité une seule fois avec **Stripe Identity** :
photo recto/verso de sa pièce d'identité (carte, passeport ou permis) et selfie en direct. Stripe vérifie que le
document est authentique et que le visage correspond, et garde ces images ; Yuniid ne reçoit que le résultat et le
nom vérifié (montré à l'autre membre une fois la location confirmée), et la date de naissance lue sur le document,
qui remplace celle déclarée (`birth_verified = 1`) ; moins de 18 ans → refusé. On ne peut pas non plus louer chez un
propriétaire non vérifié (`owner_unverified`).

- **Lancement** : les `ID_FREE_FIRST` (50) premières vérifications sont offertes ; ensuite 1,99 €.
- **Frais uniques** payés par le membre, avant la vérification (`ID_FEE`, en centimes, 199 par défaut), sur la
  page de paiement Stripe. Un essai raté se refait sans repayer, jusqu'à 3 essais.
- **Activation** : `ID_VERIFY = "1"` dans `wrangler.toml`, une fois Stripe Identity accepté sur le compte Stripe
  (dashboard.stripe.com/identity/application). Tant que c'est `"0"`, seule la majorité déclarée est demandée.
  Le jour de l'activation, mettre en pause les annonces des propriétaires pas encore vérifiés :
  `UPDATE items SET status='paused' WHERE status='active' AND owner_id IN (SELECT id FROM users WHERE id_status != 'verified')`
  (ils les remettent en ligne eux-mêmes une fois vérifiés).
- **Webhook** : ajouter les événements `identity.verification_session.verified`, `.requires_input`, `.processing`
  et `.canceled` au point de réception Stripe du compte Yuniid (le retour sur le site relit aussi l'état chez Stripe).
- Code : `src/identity.js`, page `#/verification`. Test : lancer un second serveur local avec `--var ID_VERIFY:1 --var ID_FREE_FIRST:0`
  sur le port 8788, puis `node scripts/smoke-identity.mjs` (28 vérifications).

## Référencement (SEO)

- Vraies adresses (`/objet/…`, `/location/jardin`, `/aide`, `/legal/conditions`…) au lieu de `#/…`. Les anciens liens
  en `#/` sont convertis au chargement. La démo garde les adresses en `#/`.
- `src/seo.js` sert chaque page publique avec son titre, sa description, ses mots-clés, l'adresse canonique,
  les variantes de langue (`?lang=nl`, `?lang=en`, hreflang), Open Graph et Twitter (aperçu `public/og.png`
  1200×630, ou la photo de l'annonce), les données structurées schema.org (Organization, WebSite avec recherche,
  BreadcrumbList, ItemList, Product avec Offer au prix par jour et note) et un contenu lisible sans JavaScript.
- Pages privées (espace, réservations, panier, connexion…) et recherches précises : `noindex`.
- `/robots.txt` et `/sitemap.xml` (pages, catégories, annonces avec photo et variantes de langue) générés à la volée.
- Icônes : `favicon.ico`, `favicon.svg`, `apple-touch-icon.png`, `icon-192/512.png`, `site.webmanifest`.

## État des lieux sur place, scellé

- **Au retrait**, chez le propriétaire : seule la personne qui loue fait l'état des lieux. Elle saisit le **code de
  remise** (6 chiffres, valable 15 min, 5 essais) que le propriétaire affiche sur son téléphone : la preuve qu'ils sont
  ensemble.
- **Au retour** : seul le propriétaire fait l'état des lieux, devant la personne qui rend l'objet et avec le code
  qu'elle affiche. Il coche une case qui **certifie** l'objet rendu en parfait état de marche et de fonctionnement,
  ou décrit les dégâts. Cet état des lieux **clôt la location** (plus de bouton « objet rendu »). Retour certifié
  parfait : la caution est libérée aussitôt, plus de retenue possible. Sans retour fait, la location se clôt seule
  le lendemain de la fin (`RETURN_DAYS` dans `src/checks.js` pour faire l'état des lieux encore 2 jours après).
- Photos prises sur le moment : appareil photo du téléphone, date de prise de vue de moins de 15 min, et toutes
  envoyées moins de 30 min avant la validation. Le serveur note l'heure et l'empreinte SHA-256 de chaque photo et
  scelle l'état des lieux (photos, état, remarques, auteur, heure, présence, certification), revérifié à l'affichage.
- Code : `src/checks.js` (route `POST /api/bookings/:id/handover/:kind`), migrations `0010` et `0011`.

## Avis croisés (48 h)

Quand une location est terminée, le loueur et le locataire reçoivent automatiquement une demande d'avis
(notification + e-mail), avec un bouton « Laisser un avis » des deux côtés. Ils ont jusqu'à **2 jours après le
dernier jour de location** (`REVIEW_DAYS` dans `src/reviews.js`). Un rappel part le dernier jour à qui n'a pas
encore donné son avis.

- **Avis à l'aveugle** : un avis reste caché tant que l'autre n'a pas donné le sien. Les deux sont publiés ensemble,
  ou à la fin du délai (la tâche horaire s'en charge). Après le délai, plus d'avis possible.
- **Deux notes par membre** : « comme loueur » et « comme locataire ». La note d'une annonce ne compte que les avis
  des locataires sur le propriétaire.
- Code : `src/reviews.js`, `reviewHousekeeping` dans `src/bookings.js`, migration `0009_avis.sql`.

## E-mails

Nouvelle demande, réponse, annulation, message, avis, mot de passe oublié : envoyés via
Resend si une clé est présente. Renseigner `EMAIL_FROM` (ex. `Yuniid <bonjour@ton-domaine.be>`)
et `PUBLIC_ORIGIN` (ex. `https://yuniid.be`) dans `wrangler.toml`, puis :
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
Puis ouvrir http://localhost:8787. Test complet (crée des données de démonstration),
dans un second terminal :
```
node scripts/smoke.mjs
```
Pour tester aussi le paiement sans toucher à Stripe, lancer le faux Stripe :
```
node scripts/stripe-mock.mjs
```
puis le serveur avec :
```
npx wrangler dev --var ID_VERIFY:0 --var FEE_PERCENT:7 --var STRIPE_API_BASE:http://127.0.0.1:12111 --var STRIPE_SECRET_KEY:sk_test_local --var STRIPE_WEBHOOK_SECRET:whsec_local
```
Le test complet passe alors à 194 vérifications (inscription aux virements dans Yuniid, IBAN, pièce d'identité, paiement
Bancontact, webhook signé, virement au propriétaire, remboursement, caution bloquée).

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
Le site est alors en ligne sur `https://yuniid.<ton-compte>.workers.dev`.
Il est en ligne sur https://yuniid.be (l’ancienne adresse https://lokalo.littledreamphotos-be.workers.dev y renvoie ; l’API y reste joignable pour Stripe) (base D1 `lokalo-ue` et photos R2 `lokalo-photos` en **juridiction UE** : stockées et traitées dans
l'Union européenne ; polices hébergées par le site, aucun service tiers chargé dans les pages).

Pages légales (#/legal/…) : mentions légales, conditions générales, confidentialité et cookies,
annulation et remboursement, hébergement des données, contact et signalement, en FR, NL et EN.
Les coordonnées de l'exploitant se remplissent une seule fois dans `public/legal.js` (objet `COMPANY`) ;
tant qu'un champ est vide, il s'affiche en rouge « à compléter ». Textes à faire relire par un juriste.

Si l'envoi des fichiers du site échoue (« Asset upload failed … 401 », par exemple derrière un relais
qui réécrit l'en-tête Authorization), `npm run deploy:embed` intègre les fichiers de `public/` dans
le Worker et déploie sans envoi séparé. Pour un nom de
domaine à toi, ajoute-le dans Cloudflare → Workers → yuniid → Domaines.

Après une mise à jour qui ajoute une migration (dossier `migrations/`), relancer
`npm run db:remote` avant `npm run deploy`.

## Pour aller plus loin

- Recherche par distance (« à moins de 10 km ») avec les coordonnées des communes.
- Conditions générales, vie privée (RGPD) et assurance : à faire valider avant
  l'ouverture au public.

## Démo dans le navigateur

`npm run demo` construit `demo/dist/` : le vrai worker et le vrai site tournent entièrement dans le navigateur (base sql.js, paiements Stripe simulés, données fictives gardées dans le navigateur du visiteur). Servir le dossier avec n'importe quel serveur statique.
