---
name: Yuniid
description: Location de matériel entre voisins, partout en Belgique ; place de marché claire signée à la ligne claire.
colors:
  ink: "#141414"
  ink-2: "#4A4A4A"
  ink-3: "#6E6E6E"
  line: "#E7E5E0"
  line-2: "#D6D3CC"
  bg: "#FFFFFF"
  bg-2: "#F7F6F3"
  bg-3: "#EFEDE8"
  sun: "#FFD21A"
  sun-2: "#FFE680"
  sun-soft: "#FFF6CC"
  red: "#E5372A"
  red-ink: "#C42A1F"
  red-soft: "#FDECEA"
  green: "#1E9E5A"
  green-ink: "#167A45"
  green-soft: "#E3F5EA"
  blue-soft: "#E8F0FB"
  illo-sky: "#5AA9FF"
  illo-leaf: "#3DBE6E"
typography:
  display:
    fontFamily: "Figtree, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(2rem, 7vw, 3.4rem)"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Figtree, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(1.6rem, 4.6vw, 2.4rem)"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Figtree, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(1.2rem, 2.8vw, 1.5rem)"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Figtree, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Figtree, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "0.9rem"
    fontWeight: 700
    lineHeight: 1.2
  field-label:
    fontFamily: "Figtree, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "0.06em"
  brand:
    fontFamily: "Baloo 2, Figtree, system-ui, sans-serif"
    fontSize: "1.45rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.01em"
  sticker:
    fontFamily: "Baloo 2, Figtree, system-ui, sans-serif"
    fontSize: "1.05rem"
    fontWeight: 800
    lineHeight: 1
rounded:
  xs: "8px"
  s: "10px"
  thumb: "12px"
  r: "16px"
  panel: "20px"
  band: "24px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "24px"
  section: "28px"
  header-mobile: "64px"
  header-desktop: "72px"
  tabbar: "64px"
components:
  button-ink:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.bg}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "48px"
  button-ink-hover:
    backgroundColor: "#2C2C2C"
  button-sun:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "48px"
  button-sun-hover:
    backgroundColor: "{colors.sun-2}"
  button-line:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "48px"
  button-line-hover:
    backgroundColor: "{colors.bg-2}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "48px"
  button-sm:
    padding: "0 14px"
    height: "40px"
  icon-button:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    size: "44px"
  chip:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 14px"
    height: "40px"
  chip-on:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.bg}"
  pill-button-on:
    backgroundColor: "{colors.sun-soft}"
    textColor: "{colors.ink}"
  input:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.s}"
    padding: "10px 14px"
    height: "48px"
  card-image:
    backgroundColor: "{colors.bg-2}"
    rounded: "{rounded.r}"
  sticker-red:
    backgroundColor: "{colors.red}"
    textColor: "{colors.bg}"
    typography: "{typography.sticker}"
    rounded: "{rounded.thumb}"
    padding: "6px 10px 4px"
  sticker-sun:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.ink}"
    typography: "{typography.sticker}"
    rounded: "{rounded.thumb}"
    padding: "6px 10px 4px"
  logo-bubble:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.ink}"
    typography: "{typography.brand}"
    rounded: "14px"
    padding: "7px 14px 4px"
  status-pending:
    backgroundColor: "{colors.sun-soft}"
    textColor: "#6B5300"
    rounded: "{rounded.pill}"
    padding: "3px 9px"
  status-accepted:
    backgroundColor: "{colors.green-soft}"
    textColor: "{colors.green-ink}"
    rounded: "{rounded.pill}"
    padding: "3px 9px"
  status-last-minute:
    backgroundColor: "{colors.red-soft}"
    textColor: "{colors.red-ink}"
    rounded: "{rounded.pill}"
    padding: "3px 9px"
  panel:
    backgroundColor: "{colors.bg}"
    rounded: "{rounded.panel}"
    padding: "20px"
  panel-sun:
    backgroundColor: "{colors.sun-soft}"
    rounded: "{rounded.panel}"
    padding: "20px"
  tab-add:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.ink}"
    rounded: "18px"
    size: "52px"
  message-mine:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.ink}"
    padding: "10px 14px"
  message-theirs:
    backgroundColor: "{colors.bg-2}"
    textColor: "{colors.ink}"
    padding: "10px 14px"
---

# Design System: Yuniid

## Overview

**Creative North Star : « La place du village en ligne claire »**

Yuniid est d'abord une place de marché familière : fond blanc, photos 4:3 sans cadre, grande recherche, prix lisibles. On comprend quoi, où, combien et quand avant de remarquer le dessin. La bande dessinée belge n'arrive que là où l'écran respire : logo-bulle, bandeau d'accueil jaune, illustrations de catégories, pastilles de promo, bulles des états vides, bouton « proposer ». Elle signe les moments vides ou festifs ; elle ne décore jamais la lecture.

Le poids « BD » tient à trois moyens seulement : le trait d'encre de 2,5 px, les aplats francs et une légère rotation. Pas d'ombre portée dure, pas de dégradé, pas de texture. Tout le reste est un standard du marché soigné : densité réglable (grandes vignettes, compactes, liste), pilules arrondies, gris chauds, coins de 16 px. Le téléphone est la cible première : barre d'onglets en bas, cibles tactiles de 44 à 48 px, défilements horizontaux pour les catégories et les bons plans.

Les couleurs portent un sens fixe : le jaune est la marque et la sélection, le rouge est le prix cassé et l'alerte, le vert est le « libre ». Une couleur ne change jamais de sens d'un écran à l'autre.

**Key Characteristics:**
- Fond blanc, encre presque noire, gris chauds (jamais de gris bleuté).
- Jaune BD comme seule couleur de marque ; rouge réservé aux promos ; vert réservé à la disponibilité.
- Cartes d'annonce sans bordure : la photo arrondie porte la carte.
- Ligne claire : trait #141414 de 2,5 px, aplats, rotation de −6° à +5°, sur les objets dessinés uniquement.
- Figtree partout ; Baloo 2 seulement pour la voix « dessinée » (logo, pastilles, bulles, chiffres d'étapes, initiales).
- Icônes SVG au trait de 2 px, 24 px, bouts arrondis.

## Colors

Une palette de quotidien (blanc, encre, gris chauds) relevée par trois couleurs BD à sens fixe.

### Primary
- **Jaune Bulle** (sun) : la couleur de marque. Logo-bulle, bandeau d'accueil, bouton « proposer » de la barre d'onglets, pastille « gratuit », numéros d'étapes, avatar par défaut, messages envoyés par moi, jauge des revenus, sélection de texte, langue active. Toujours avec de l'encre dessus, jamais comme couleur de texte.
- **Jaune Pâle** (sun-2) : survol du bouton jaune et halo de focus des champs (anneau de 3 px).
- **Crème de Sélection** (sun-soft) : état actif doux : lien d'en-tête actif, filtre allumé, notification ou fil non lu, plage de dates choisie, panneau d'astuces, statut « en attente ».

### Secondary
- **Rouge Promo** (red) : prix cassé et urgence. Pastille « −30 % demain », bandeau des bons plans, compteurs de notifications et de panier, cœur des favoris rempli.
- **Rouge Encre** (red-ink) : texte rouge lisible sur blanc ou sur rouge pâle : erreurs, prix barré mis en avant, jours en promo du calendrier, bouton « supprimer ».
- **Rouge Pâle** (red-soft) : fond des puces de promo, du bloc « dernière minute », des jours en promo et du statut refusé.

### Tertiary
- **Vert Libre** (green) : point « libre » sous un jour du calendrier, coches des listes d'avantages.
- **Vert Encre** (green-ink) : texte « libre demain », « nouveau », remise dans le détail du prix, statut accepté.
- **Vert Pâle** (green-soft) : fond des statuts acceptés et survol d'un jour libre.
- **Bleu Pâle** (blue-soft) : uniquement le statut « terminé » (texte #1F4E8C).

### Neutral
- **Encre** (ink) : texte principal, trait des illustrations, bordure des pastilles, bouton principal plein, contour de focus.
- **Encre Douce** (ink-2) : texte secondaire, descriptions, paragraphes d'aide.
- **Encre Grise** (ink-3) : méta-données, légendes, icônes au repos, onglets inactifs.
- **Ligne** (line) : séparateurs et bordures fines de 1 px.
- **Ligne Appuyée** (line-2) : bordure des champs, puces et boutons-contour au repos (1,5 à 2 px).
- **Blanc** (bg) : fond de page et des surfaces.
- **Papier** (bg-2) : fond de pied de page, bande « comment ça marche », récapitulatif du panier, survols.
- **Papier Foncé** (bg-3) : rails de progression, squelettes de chargement, puces neutres.

### Couleurs des illustrations
Les illustrations utilisent les trois couleurs BD plus **Bleu Ciel** (illo-sky) et **Vert Feuille** (illo-leaf), et quelques teintes de peau, de carton et de cheveux propres aux dessins. Chaque catégorie a un fond pastel fixe derrière son illustration (bricolage et photo #FFF4C2, jardin et camping #DDF5E3, nettoyage #E1EFFF, déménagement #F8EBD8, fête et autres #FFE4E1, sport #EEF0F3, enfants #FFE6EF). Ces couleurs restent dans les dessins et leurs fonds ; elles ne deviennent pas des couleurs d'interface.

### Named Rules
**La règle du sens fixe.** Jaune = marque et sélection, rouge = prix cassé ou alerte, vert = libre. Un bouton n'est jamais rouge pour « attirer l'œil », un badge n'est jamais vert pour « faire joli ».

**La règle du jaune porté.** Le jaune n'est jamais une couleur de texte ni de trait fin : c'est un aplat, toujours bordé ou recouvert d'encre.

**La règle des gris chauds.** Tous les neutres tirent vers le papier (#F7F6F3, #E7E5E0) ; aucun gris froid ou bleuté.

## Typography

**Display Font:** Figtree (avec system-ui, -apple-system, Segoe UI, sans-serif)
**Body Font:** Figtree (mêmes replis)
**Label/Mono Font:** Baloo 2 pour la voix dessinée (avec Figtree en repli)

**Character:** Figtree, grotesque ronde et franche, fait tout le travail de lecture, des gros titres serrés aux prix. Baloo 2, ronde et gourmande, est la voix des bulles : elle ne parle que dans les objets dessinés.

### Hierarchy
- **Display** (800, clamp(2rem, 7vw, 3.4rem), 1.02) : titre du bandeau d'accueil uniquement, 14 caractères de large au plus, approche resserrée (−0,03em).
- **Headline** (800, clamp(1.6rem, 4.6vw, 2.4rem), 1.15) : titre de page (recherche, fiche objet, panier, espace perso).
- **Title** (800, clamp(1.2rem, 2.8vw, 1.5rem), 1.15) : titres de section ; 1.1rem dans les panneaux ; 1rem / 700 pour les sous-titres et titres de carte.
- **Body** (400, 16px, 1.5) : texte courant ; descriptions limitées à 70ch, paragraphes d'aide à 40–46ch.
- **Label** (700, 0.9rem) : boutons, puces, onglets, liens d'en-tête, libellés de champ (0.92rem).
- **Field label** (800, 0.75rem, +0,06em, majuscules) : uniquement les petites étiquettes à l'intérieur de la barre de recherche (Quoi / Où / Quand), de la boîte de dates de réservation, et les jours de la semaine du calendrier.
- **Brand** (Baloo 2, 800, 1.45rem, 1) : logo-bulle. **Sticker** (Baloo 2, 800, 1.05rem, 1) : pastilles de promo ; Baloo 2 700 à 1.1rem pour les bulles de dialogue, 800 pour les numéros d'étapes et les initiales d'avatar.
- **Prix** : Figtree 800, 1.05rem sur les cartes, 1.6rem dans la boîte de réservation ; chiffres tabulaires pour les montants et tableaux.

### Named Rules
**La règle des deux voix.** Baloo 2 ne sert qu'aux objets dessinés : logo, pastilles, bulles, numéros d'étapes, initiales. Jamais un titre, jamais un paragraphe.

**La règle de l'étiquette intérieure.** Les majuscules espacées sont réservées aux étiquettes placées dans un champ ou une cellule. Elles ne surmontent jamais un titre.

## Layout

Mobile d'abord, en une colonne avec une gouttière de 16 px (conteneur min(1240px, 100% − 32px)). Pages étroites (panier, réservation, aide) à 880 px, puis 1040 px sur grand écran. En-tête collant de 64 px (72 px dès 960 px), barre d'onglets fixe de 64 px en bas du téléphone, plus la zone de sécurité.

Deux paliers : **640 px** (tablette : grilles plus larges, barre de recherche en ligne, tiroir de filtres latéral de 420 px) et **960 px** (bureau : barre d'onglets masquée, recherche dans l'en-tête, colonnes latérales collantes à hdr + 20 px pour la boîte de réservation, le récapitulatif du panier, la navigation de l'espace perso et l'aperçu de l'éditeur).

Trois densités de grille choisies par l'utilisateur :
- **Grandes vignettes** : 2 colonnes, puis 3, puis 4 (espacement 24/16 px, puis 32/20 px).
- **Compactes** : 3, puis 4, puis 6 colonnes ; titre sur une ligne, méta réduite, pastilles sans sous-texte.
- **Liste** : vignette de 132 px (200 px sur tablette) à gauche, filet entre les lignes ; deux colonnes sur bureau.

Les catégories et les bons plans défilent à l'horizontale sur téléphone (accroche par élément, débord jusqu'au bord de l'écran) ; sur bureau, les catégories s'alignent sur une rangée et les bons plans passent en carrousel à 4 cartes avec flèches.

Rythme vertical : sections de 28 px, blocs de fiche de 24 px séparés par un filet, panneaux de 20 px de marge intérieure, pas de base de 4 px (8 / 12 / 16 / 20 / 24).

## Elevation & Depth

Le système est plat. La profondeur vient des aplats, des filets fins et du trait d'encre, pas des ombres. Deux ombres douces et diffuses existent pour ce qui flotte réellement au-dessus de la page : menus déroulants, toast, boîte de réservation, barre de recherche du bandeau, survol du bouton compte. L'en-tête et la barre d'onglets sont translucides (blanc à 94–97 % avec flou) pour rester lisibles au défilement.

### Shadow Vocabulary
- **Ambiante** (`box-shadow: 0 1px 2px rgba(20,20,20,.06), 0 8px 24px rgba(20,20,20,.08)`) : boîte de réservation, survol du bouton compte.
- **Flottante** (`box-shadow: 0 2px 6px rgba(20,20,20,.08), 0 24px 48px rgba(20,20,20,.14)`) : menus, toast, barre de recherche du bandeau.
- **Contact** (`box-shadow: 0 1px 4px rgba(0,0,0,.12)`) : bouton favori posé sur une photo, segment actif du choix d'affichage.

### Named Rules
**La règle du trait d'encre.** Le poids BD tient au trait #141414 de 2,5 px, aux aplats et à la légère rotation, rien d'autre. Aucune ombre portée dure décalée (sans flou) : elle a été retirée volontairement à la revue finale.

**La règle du flottant seul.** Une ombre signale un objet qui flotte (menu, toast, boîte collante). Une carte posée dans la page n'a ni ombre ni bordure.

## Shapes

Formes douces et pleines. Pilule (999px) pour tout ce qu'on touche : boutons, puces, onglets, statuts, toast. 16 px pour les photos d'annonce et les menus ; 20 px pour les panneaux, la boîte de réservation et le bandeau rouge des bons plans ; 24 px pour la bande propriétaire et le tiroir ; 12 px pour les vignettes ; 10 px pour les champs ; 22 px pour la tuile de catégorie.

Deux épaisseurs de contour : 1 à 2 px gris pour l'interface (champs, puces, panneaux), 2,5 px encre pour les objets dessinés (logo-bulle, pastilles, bulles, bouton « proposer », bas du bandeau d'accueil, barre de recherche du bandeau, numéros d'étapes). Les bulles ont une queue dessinée en CSS (carré bordé et incliné, ou triangle découpé).

### Named Rules
**La règle de la légère rotation.** Seuls les objets dessinés penchent, entre −6° et +5° : logo (−2°), pastilles (−5°), bouton « proposer » (−3°), illustrations (−4° à −6°), bulles (+2°), maquette propriétaire (+1,5°). Au survol, ils se redressent ou basculent de quelques degrés. Une photo, une carte de grille ou un bloc de lecture ne penche jamais.

## Components

### Buttons
Pilules franches, tactiles, sans ombre.
- **Shape :** pilule (999px), hauteur 48 px (40 px en petit), bordure de 2 px.
- **Principal encre :** fond encre, texte blanc, 700 ; survol #2C2C2C. Action principale de chaque écran (Chercher, Réserver).
- **Jaune :** fond jaune bordé d'encre, texte encre ; survol jaune pâle. Proposer du matériel, actions de marque.
- **Contour :** fond blanc, bordure encre ; survol papier. **Fantôme :** transparent, survol papier. **Danger :** texte rouge encre, bordure rouge pâle.
- **Hover / Focus :** enfoncement de 1 px et 99 % à l'appui ; contour de focus de 3 px encre décalé de 2 px partout dans l'application.
- **Boutons-icônes :** ronds de 44 px (36 px en petit), icône de 22 px, survol papier.

### Chips
- **Style :** pilule de 40 px, bordure 1,5 px ligne appuyée, fond blanc, libellé 700 ; les puces de catégorie portent une mini-illustration de 26 px.
- **State :** survol bordure encre ; active pleine encre, texte blanc. Les filtres allumés passent en crème avec bordure encre ; un compteur rouge s'y ajoute.

### Cards / Containers
- **Corner Style :** photo à 16 px (12 px en compact et en liste).
- **Background :** aucune surface ; la photo 4:3 porte la carte, ou à défaut l'illustration de catégorie inclinée sur son fond pastel.
- **Shadow Strategy :** aucune (voir Elevation & Depth). Au survol, la photo zoome à 104 %, l'illustration bascule.
- **Border :** aucune ; en liste, un filet sous chaque ligne.
- **Internal Padding :** 10 px au-dessus du texte ; titre sur 2 lignes, méta grise (commune, distance), prix en 800.
- **Panneaux :** 20 px de marge intérieure, coins de 20 px, filet de 1,5 px ; variante jaune (crème, trait d'encre de 2,5 px) pour les appels à l'action de l'espace perso.

### Inputs / Fields
- **Style :** hauteur 48 px, bordure 1,5 px ligne appuyée, coins de 10 px, fond blanc, texte 16 px (pas de zoom iOS).
- **Focus :** bordure encre et halo jaune pâle de 3 px ; survol bordure encre grise.
- **Error / Disabled :** message en rouge encre 600 sous le champ ; boutons désactivés à 45 % d'opacité.
- **Interrupteur :** rail de 48 × 28 px, gris au repos, encre allumé avec une pastille jaune.

### Navigation
- **En-tête :** blanc translucide, filet bas ; logo-bulle à gauche, puis (sur bureau, hors accueil) recherche en pilule au halo jaune au focus ; liens Bons plans et Explorer, bouton-contour « Proposer », boutons-icônes favoris, notifications et panier avec compteur rouge, puis le bouton compte en pilule (menu + avatar) ou, déconnecté, le bonhomme « Connexion ». Lien actif sur fond crème ; menus déroulants blancs à coins de 16 px avec l'ombre flottante.
- **Barre d'onglets (téléphone) :** 5 onglets, icônes de 24 px et libellés de 0.7rem, inactifs en encre grise, actif en encre avec un trait d'icône à 2,5 ; au centre, le bouton « proposer » carré-arrondi jaune de 52 px, bordé d'encre et incliné de −3°.
- **Espace perso :** onglets en pilules défilantes sur téléphone, colonne latérale collante de 260 px sur bureau ; onglet actif plein encre.

### Pastilles (stickers)
Étiquettes de BD collées en haut à gauche de la photo : bordure encre 2,5 px, coins de 12 px, inclinées de −5°, chiffre en Baloo 2 800 et petite mention en majuscules en dessous (« demain », « aujourd'hui »). Rouge pour une promo, jaune pour « gratuit ». En compact et en liste, la mention disparaît.

### Bulles et états vides
Un état vide n'est jamais une phrase grise seule : une illustration inclinée de catégorie (56 à 140 px) parle dans une bulle blanche bordée d'encre, suivie d'un lien d'action. Le bandeau d'accueil, la connexion et l'aide reprennent la même bulle en Baloo 2.

### Calendrier de disponibilité
Jours ronds de 40 px. Libre : chiffre vert encre et point vert. Promo : fond rouge pâle, chiffre rouge encre et prix réduit en dessous. Réservé : gris barré sur papier foncé. Bloqué : contour pointillé, barré. Sélection : rond encre plein, plage en crème. Légende toujours affichée sous la grille.

### Barre de recherche du bandeau
Bloc blanc bordé d'encre 2,5 px sur le jaune : trois champs étiquetés (Quoi, Où, Quand) puis le bouton encre « Chercher ». Empilée avec coins de 20 px sur téléphone, en pilule pleine largeur sur bureau.

## Do's and Don'ts

### Do:
- **Do** dessiner toute nouvelle illustration en ligne claire : trait #141414 de 2,5 px, joints et bouts arrondis, aplats francs, grille de 64 px, sur le fond pastel de sa catégorie.
- **Do** dessiner toute nouvelle icône au trait de 2 px dans une grille de 24 px, en SVG, couleur héritée du texte.
- **Do** donner à chaque état vide une illustration inclinée et une bulle, puis une action.
- **Do** garder le sens des couleurs : jaune pour la marque et la sélection, rouge pour le prix cassé, vert pour le libre.
- **Do** viser des cibles tactiles de 44 px minimum (48 px pour les boutons et les champs).
- **Do** prévoir chaque libellé en FR, NL et EN : les mots néerlandais sont plus longs, les boutons et puces doivent pouvoir s'allonger sans casser la ligne.
- **Do** respecter la réduction des animations : transitions courtes (0,15 à 0,3 s, courbe cubic-bezier(.2,.8,.2,1)) et neutralisées si l'utilisateur le demande.

### Don't:
- **Don't** ajouter d'ombre portée dure décalée sans flou, ni sur les pastilles, ni sur les boutons, ni sur les cartes.
- **Don't** utiliser de texte en dégradé ni de dégradé décoratif ; les illustrations sont en aplats.
- **Don't** placer d'étiquette en petites majuscules au-dessus d'un titre (kicker, surtitre).
- **Don't** utiliser d'émoji comme icône ou comme illustration.
- **Don't** poser de bordure latérale colorée épaisse sur une carte, une alerte ou un élément de liste.
- **Don't** mettre de bordure ni d'ombre aux cartes d'annonce de la grille.
- **Don't** faire pencher une photo, un bloc de texte ou une carte de grille.
- **Don't** écrire un titre ou un paragraphe en Baloo 2.
- **Don't** utiliser le jaune comme couleur de texte, ni le rouge hors promo, alerte ou suppression.
