# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Locataires** : particuliers en Belgique qui ont besoin ponctuellement de matériel (bricolage, jardin, nettoyage, déménagement, fête…), souvent pour un week-end ou en dernière minute, et qui préfèrent louer près de chez eux plutôt qu'acheter.
- **Propriétaires (loueurs particuliers)** : particuliers qui ont du matériel peu utilisé et veulent le rentabiliser sans effort, en gardant la main sur leurs jours et leur prix.
Les deux publics sont prioritaires à part égale (confirmé) : chercher vient en premier, mais proposer son matériel doit rester très visible, car une plateforme vide ne sert à personne.

## Product Purpose
Permettre la location de matériel entre particuliers, commune par commune, partout en Belgique : publier un objet, afficher ses disponibilités, réserver à l'avance ou en dernière minute, échanger par message, se laisser un avis. Réussite : un objet libre trouve preneur, et un voisin trouve l'outil dont il a besoin en quelques minutes.

## Positioning
La dernière minute comme mécanisme central : un objet libre demain que personne n'a réservé peut être mis en promo d'un clic, ou se mettre en promo tout seul. Les « bons plans » font se rencontrer l'offre inutilisée et le besoin urgent.

## Operating Context
- Usage majoritairement sur téléphone, souvent dans l'urgence (« il me faut une échelle demain »).
- Remise de l'objet en main propre ; coordonnées échangées seulement après confirmation.
- Belgique trilingue : français, néerlandais, anglais.

## Capabilities and Constraints
- Comptes, annonces (photos, prix/jour, caution, durée min.), calendrier d'indisponibilités, réservation immédiate ou sur validation, demandes de dernière minute, promotions (période, un clic pour demain, automatique), messagerie par réservation, avis croisés.
- Modèle économique (confirmé) : commission d'environ 7 % ajoutée au total payé par le locataire ; le propriétaire touche le prix qu'il a fixé. Le paiement en ligne passe par Stripe (Bancontact) ; sans clé Stripe, la plateforme fonctionne en paiement sur place, sans commission.
- Stack : Cloudflare Worker + D1 + R2, SPA vanilla JS sans dépendance.
- Ouvert : location à l'heure / demi-journée (évoquée, non décidée).

## Brand Commitments
- Nom : **Yuniid** (confirmé).
- Tutoiement, ton de voisin, simple et direct.

## Evidence on Hand
Aucun témoignage, chiffre d'usage, partenaire ni photo réelle : ne rien inventer. Les compteurs (objets, communes, membres) viennent de la base.

## Product Principles
1. Compris en cinq secondes : quoi, où, combien, quand.
2. Le prix total est toujours visible avant de s'engager, commission comprise.
3. La dernière minute est un avantage, pas une exception.
4. Confiance entre inconnus : coordonnées après confirmation, avis, caution.
5. Publier un objet doit être plus simple que de le prêter à la main.

## Accessibility & Inclusion
Lisible et utilisable au téléphone, au clavier et au lecteur d'écran ; textes en FR, NL et EN.
