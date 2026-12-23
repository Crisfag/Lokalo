// Pages légales de Yuniid (FR, NL, EN).
// Les coordonnées de l'exploitant se remplissent ici, une seule fois, et apparaissent partout.
// Textes rédigés à partir du fonctionnement réel du site : à faire relire par un juriste avant le lancement public.
const COMPANY = {
  name: "Little Dream Photography",      // ex. « Little Dream Photography SRL » ou « Prénom Nom (Little Dream Photography) »
  form: { fr: "Entreprise en personne physique", nl: "Onderneming natuurlijke persoon", en: "Sole proprietorship" },      // ex. « entreprise en personne physique », « SRL »
  address: { fr: "Rue de la Gotte 12, 4120 Rotheux-Rimière, Belgique", nl: "Rue de la Gotte 12, 4120 Rotheux-Rimière, België", en: "Rue de la Gotte 12, 4120 Rotheux-Rimière, Belgium" },   // adresse du siège ou de l'établissement
  bce: "0636.835.982",     // numéro d'entreprise (BCE / KBO), ex. « 0123.456.789 »
  vat: "BE 0636.835.982",     // numéro de TVA, ou vide si non assujetti
  email: "info@yuniid.be",     // e-mail de contact
};
const LEGAL_UPDATED = "2026-12-20";
const LEGAL_PAGES = ["mentions", "conditions", "confidentialite", "annulation", "donnees", "contact"];

const LEGAL = {
fr: {
  nav: { mentions: "Mentions légales", conditions: "Conditions générales", confidentialite: "Confidentialité et cookies", annulation: "Annulation et remboursement", donnees: "Hébergement des données", contact: "Contact et signalement" },
  title: "Informations légales", updated: "Dernière mise à jour : {d}", todo: "à compléter",
  mentions: `
<p>Yuniid est une place de marché en ligne qui met en relation des particuliers en Belgique pour la location de matériel entre eux.</p>
<h2>Exploitant du site</h2>
<ul><li><b>Nom :</b> {name}</li><li><b>Forme :</b> {form}</li><li><b>Adresse :</b> {address}</li><li><b>Numéro d'entreprise (BCE) :</b> {bce}</li><li><b>TVA :</b> {vat}</li><li><b>E-mail :</b> {email}</li></ul>
<h2>Hébergement</h2>
<p>Le site et ses données sont hébergés par Cloudflare, Inc. (101 Townsend Street, San Francisco, CA 94107, États-Unis). La base de données et les photos sont stockées dans l'Union européenne (juridiction UE). Voir <a href="#/legal/donnees">Hébergement des données</a>.</p>
<h2>Paiements</h2>
<p>Les paiements en ligne et les cagnottes sont gérés par Stripe Payments Europe, Limited (1 Grand Canal Street Lower, Dublin 2, Irlande), établissement de monnaie électronique agréé par la Banque centrale d'Irlande. Yuniid ne conserve jamais les numéros de carte.</p>
<h2>Propriété intellectuelle</h2>
<p>Le nom Yuniid, le logo, les illustrations et le code du site appartiennent à l'exploitant. Les annonces, photos et textes publiés par les membres restent leur propriété ; ils accordent à Yuniid le droit de les afficher sur le site le temps de leur publication.</p>
<h2>Point de contact (règlement sur les services numériques)</h2>
<p>Autorités, membres et utilisateurs peuvent joindre Yuniid à l'adresse {email}, en français, en néerlandais ou en anglais.</p>`,
  conditions: `
<p>Ces conditions s'appliquent à toute personne qui utilise Yuniid. En créant un compte, tu les acceptes.</p>
<h2>1. Le rôle de Yuniid</h2>
<p>Yuniid met en relation des personnes qui prêtent du matériel (les <b>loueurs</b>) et des personnes qui veulent l'emprunter contre paiement (les <b>locataires</b>). Le contrat de location est conclu directement entre les deux membres. Yuniid n'est ni propriétaire, ni loueur, ni vendeur du matériel : Yuniid fournit le site, la messagerie, la réservation, l'état des lieux et le paiement en ligne.</p>
<h2>2. Compte</h2>
<ul><li><b>Yuniid est réservé aux personnes majeures (18 ans ou plus).</b> À l'inscription, chaque membre indique sa date de naissance et certifie avoir 18 ans ou plus. Un mineur ne peut pas ouvrir de compte ; un parent peut louer ou publier pour son enfant avec son propre compte, sous sa responsabilité.</li><li>Avant de publier sa première annonce, de faire sa première location ou d'accepter une location, chaque membre vérifie son identité et son âge une seule fois (pièce d'identité recto/verso et selfie en direct, via Stripe). Une vérification qui montre un âge inférieur à 18 ans est refusée. Des frais de vérification uniques, affichés avant paiement, sont à la charge du membre (offerts aux 50 premiers membres pendant le lancement) ; ils ne sont payés qu'une fois et ne sont pas remboursables une fois la vérification lancée, sauf si elle ne peut pas aboutir à cause de Yuniid. Un essai raté peut être refait sans payer à nouveau, jusqu'à trois essais.</li><li>Il faut donner des informations exactes (nom, commune, téléphone si demandé).</li><li>Un compte est personnel. Garde ton mot de passe secret ; tu es responsable de ce qui se fait avec ton compte.</li><li>Tu peux supprimer ton compte à tout moment depuis Mon espace → Réglages, s'il n'y a plus de réservation en cours.</li></ul>
<h2>3. Annonces</h2>
<ul><li>Le loueur décrit honnêtement l'objet, son état, son prix, la caution et les conditions de remise. Les photos doivent montrer le vrai objet.</li><li>L'objet doit appartenir au loueur (ou il doit avoir le droit de le louer), être sûr, propre et en état de marche, avec son mode d'emploi si nécessaire.</li><li>Interdits : armes, objets illégaux, volés ou contrefaits, produits dangereux, véhicules qui demandent une immatriculation ou un permis, médicaments, animaux, et tout ce qui est contraire à la loi.</li><li>Yuniid peut retirer une annonce ou suspendre un compte qui ne respecte pas ces règles ; la personne concernée reçoit les raisons de la décision et peut la contester en écrivant à {email}.</li></ul>
<h2>4. Réservation et contrat de location</h2>
<ul><li>Le locataire envoie une demande ; le loueur l'accepte ou la refuse (ou elle est acceptée directement si le loueur a activé la réservation immédiate).</li><li>Une fois acceptée, la location engage les deux membres aux dates, au prix et aux conditions affichés.</li><li>Le locataire utilise l'objet avec soin, conformément à son usage normal, et le rend propre, à la date prévue, dans l'état où il l'a reçu (usure normale exceptée).</li><li>Les états des lieux se font sur place, au moment même de la remise. Au retrait, seul le locataire fait l'état des lieux de départ (photos et remarques), en saisissant le code de remise affiché par le loueur. Au retour, seul le loueur fait l'état des lieux de retour, en présence du locataire et avec le code affiché par celui-ci ; il vérifie que l'objet fonctionne et certifie qu'il a été rendu en parfait état de marche et de fonctionnement, ou décrit les dégâts constatés. Cet état des lieux clôt la location. Aucun membre ne peut écrire ni modifier l'état des lieux de l'autre.</li><li>Les photos se prennent en direct ; Yuniid note l'heure de chaque photo et scelle l'état des lieux une fois validé. Il ne peut plus être modifié par personne et sert de preuve en cas de désaccord. Pour retenir une partie de la caution, le loueur doit avoir constaté le dégât dans l'état des lieux de retour ; s'il certifie un retour en parfait état, la caution est libérée aussitôt.</li></ul>
<h2>5. Prix, frais et paiement</h2>
<ul><li>Le loueur fixe son prix par jour. Quand le loueur accepte le paiement en ligne, Yuniid ajoute des frais de service de <b>{fee} %</b> payés par le locataire, avec un minimum pour les petits montants qui couvre les frais de paiement (par exemple 0,50 € pour une location de 5 €). Le total est affiché avant le paiement. Un paiement en main propre n'a pas de frais.</li><li>Paiement en ligne par Bancontact, carte ou cagnotte Yuniid, dans le délai affiché (24 heures, ou 3 heures si la location commence aujourd'hui ou demain). Sans paiement dans ce délai, la réservation est annulée automatiquement.</li><li>Yuniid encaisse le paiement pour le compte du loueur et le garde jusqu'à la fin de la location. Le prix est versé dans la cagnotte du loueur le lendemain de la fin ; les frais de service reviennent à Yuniid.</li></ul>
<h2>6. Cagnotte et paiements aux loueurs</h2>
<ul><li>Pour recevoir des paiements en ligne, le loueur active sa cagnotte en donnant son identité et son IBAN. Ces informations sont transmises à Stripe, qui ouvre un compte de paiement à son nom ; la loi contre le blanchiment impose cette vérification. Le loueur accepte aussi l'<a href="https://stripe.com/fr-be/legal/connect-account" target="_blank" rel="noopener">accord de compte connecté Stripe</a>.</li><li>Le loueur vire sa cagnotte vers son compte bancaire quand il le veut, ou l'utilise pour payer une location sur Yuniid. Stripe peut virer d'office un solde resté trop longtemps.</li><li>Chaque loueur est responsable de déclarer ses revenus. Lorsque la loi l'impose (par exemple la directive européenne DAC7), Yuniid communique certaines informations aux autorités fiscales.</li></ul>
<h2>7. Caution</h2>
<ul><li>Le loueur peut demander une caution. Par défaut, elle se règle à la remise, entre les membres.</li><li>Si le loueur choisit de la bloquer sur la carte du locataire, le montant est réservé (pas débité) la veille de la location. Au retour, le loueur a 48 heures pour la libérer ou en retenir une partie avec une raison visible par le locataire ; sans réponse, elle est libérée automatiquement.</li><li>Une retenue doit correspondre à un dommage réel, à un manque ou à un retard, prouvé si possible par les états des lieux.</li></ul>
<h2>8. Annulation</h2>
<p>Voir <a href="#/legal/annulation">Annulation et remboursement</a>. En résumé : annulation gratuite et remboursement complet, frais compris, jusqu'à la remise de l'objet.</p>
<h2>9. Dommages, perte et litiges entre membres</h2>
<ul><li>Le locataire est responsable de l'objet de la remise au retour. En cas de dommage, de perte ou de vol, il indemnise le loueur (réparation ou valeur de remplacement tenant compte de l'usure), au-delà de la caution si nécessaire.</li><li>Yuniid ne propose pas d'assurance. Chaque membre vérifie sa propre assurance (responsabilité civile familiale, habitation).</li><li>En cas de désaccord, les membres cherchent d'abord une solution à l'amiable via la messagerie. Yuniid peut aider en consultant les états des lieux et les messages, sans être arbitre ni responsable de l'issue.</li></ul>
<h2>10. Responsabilité de Yuniid</h2>
<p>Yuniid agit comme intermédiaire et hébergeur des contenus publiés par les membres. Yuniid n'est pas responsable de l'état, de la sécurité ou de la conformité des objets, ni de l'exécution des locations par les membres, sauf faute de sa part. Yuniid fait de son mieux pour que le site fonctionne en continu, sans pouvoir le garantir. Rien dans ces conditions ne limite les droits que la loi accorde aux consommateurs.</p>
<h2>11. Comportement et signalement</h2>
<p>Respect, honnêteté et ponctualité sont attendus de chacun. Les propos insultants, la fraude, les annonces trompeuses et les paiements en dehors de Yuniid pour éviter les frais sont interdits. Tout contenu illégal ou contraire à ces conditions peut être signalé : voir <a href="#/legal/contact">Contact et signalement</a>.</p>
<p><b>Avis.</b> Après chaque location, le locataire et le loueur peuvent se noter mutuellement (1 à 5 étoiles et un commentaire), dans les 48 heures qui suivent la fin de la location. Les deux avis sont publiés ensemble, ou à la fin de ce délai. Un avis doit être honnête, porter sur la location réellement vécue et ne contenir ni insulte ni donnée personnelle ; Yuniid peut retirer un avis qui ne respecte pas ces règles. Les notes sont affichées sur le profil, séparément comme loueur et comme locataire.</p>
<h2>12. Modifications</h2>
<p>Yuniid peut modifier ces conditions. Les membres sont prévenus avant l'entrée en vigueur d'un changement important ; les réservations déjà acceptées restent soumises aux conditions en vigueur au moment de leur acceptation.</p>
<h2>13. Droit applicable et litiges</h2>
<p>Ces conditions sont soumises au droit belge. En cas de litige avec Yuniid, écris d'abord à {email}. Tu peux aussi t'adresser gratuitement au Service de Médiation pour le Consommateur (North Gate II, boulevard du Roi Albert II 8, 1000 Bruxelles, <a href="https://www.mediationconsommateur.be" target="_blank" rel="noopener">mediationconsommateur.be</a>). À défaut d'accord, les tribunaux belges sont compétents ; un consommateur peut toujours saisir le tribunal de son domicile.</p>`,
  confidentialite: `
<p>Yuniid collecte uniquement les données nécessaires pour faire fonctionner la location entre voisins. Pas de publicité, pas de revente de données, pas de traceurs.</p>
<h2>Responsable du traitement</h2>
<p>{name}, {address}, numéro d'entreprise {bce}. Contact pour toute question sur tes données : {email}.</p>
<h2>Données traitées, finalités et bases légales</h2>
<ul>
<li><b>Compte</b> : nom, e-mail, mot de passe (chiffré, jamais lisible), commune, code postal, téléphone, présentation, photo de profil, langue. Pour gérer ton compte et les locations (exécution du contrat).</li>
<li><b>Annonces</b> : description, photos, prix, disponibilités, commune. Publiques, pour être trouvées.</li>
<li><b>Mesure d'audience</b> : pages vues, site d'où tu viens (nom de domaine seulement), type d'appareil, pays et langue, sans cookie et sans enregistrer ton adresse IP (un visiteur est compté une fois par jour). À l'inscription, la provenance de ta première visite est gardée avec ton compte. Intérêt légitime : comprendre comment Yuniid est trouvé et l'améliorer.</li><li><b>Locations</b> : réservations, messages entre membres, avis, notifications, favoris, états des lieux (photos visibles uniquement par les deux membres de la location). Exécution du contrat ; les états des lieux servent aussi de preuve en cas de litige (intérêt légitime).</li>
<li><b>Paiements</b> : Yuniid enregistre le montant, l'état du paiement et les références Stripe. Les données de carte sont saisies directement chez Stripe ; Yuniid ne les voit jamais.</li>
<li><b>Cagnotte</b> : nom, date de naissance, adresse, téléphone, IBAN et, si demandé, photo de la pièce d'identité. Ces informations sont envoyées directement à Stripe pour l'ouverture du compte de paiement et les vérifications imposées par la loi contre le blanchiment (obligation légale). Yuniid ne garde ni la date de naissance, ni l'IBAN complet, ni la pièce d'identité : seuls les 4 derniers chiffres de l'IBAN sont affichés.</li>
<li><b>Âge et vérification d'identité</b> : à l'inscription, tu indiques ta date de naissance, utilisée uniquement pour vérifier que tu as 18 ans ou plus ; elle n'apparaît jamais sur ton profil. Avant sa première annonce ou sa première location, chaque membre photographie sa pièce d'identité (recto et verso) et prend un selfie en direct. Ces images et la comparaison du visage (donnée biométrique) sont traitées par Stripe (Stripe Identity), qui les conserve selon ses propres règles ; Yuniid ne les reçoit jamais. Yuniid reçoit et garde seulement le résultat, la date de la vérification, le nom vérifié (montré à l'autre membre une fois la location confirmée) et la date de naissance lue sur le document, qui remplace celle que tu avais indiquée et sert uniquement à confirmer que tu as 18 ans ou plus. Base légale : ton consentement explicite, donné en lançant la vérification, l'obligation de réserver Yuniid aux majeurs, et l'intérêt légitime des membres à savoir à qui ils confient leur matériel. Tu peux demander la suppression de ces données en écrivant à {email} ; ton badge est alors retiré.</li>
<li><b>Sécurité</b> : adresse IP et données techniques de connexion, pour protéger le site contre les abus (intérêt légitime) ; l'adresse IP est aussi transmise à Stripe lors de l'acceptation de ses conditions.</li>
</ul>
<h2>Destinataires et sous-traitants</h2>
<ul>
<li><b>Les autres membres</b> : ton prénom, ta commune, ta photo, tes annonces et tes avis sont publics. Ton téléphone n'est montré qu'à la personne avec qui tu as une location confirmée.</li>
<li><b>Cloudflare, Inc.</b> : hébergement du site, de la base de données et des photos ; données stockées dans l'Union européenne.</li>
<li><b>Stripe Payments Europe, Limited</b> (Irlande) : paiements, cagnottes et vérification d'identité. Stripe agit aussi comme responsable de traitement pour ses propres obligations légales (<a href="https://stripe.com/fr-be/privacy" target="_blank" rel="noopener">politique de Stripe</a>).</li>
<li>Les autorités, uniquement quand la loi l'impose.</li>
</ul>
<p>Certains de ces prestataires font partie de groupes établis aux États-Unis. Un éventuel transfert hors de l'Union européenne est encadré par les clauses contractuelles types de la Commission européenne et, le cas échéant, par le cadre de protection des données UE–États-Unis.</p>
<h2>Durée de conservation</h2>
<ul><li>Compte, annonces, messages, avis et états des lieux : tant que le compte existe. À la suppression du compte, ils sont effacés, photos comprises.</li><li>Sessions de connexion : 60 jours maximum.</li><li>Données comptables des paiements : conservées par Yuniid et par Stripe pendant la durée imposée par la loi comptable et fiscale belge (en principe 7 ans).</li></ul>
<h2>Tes droits</h2>
<p>Tu peux accéder à tes données, les corriger (Mon espace → Réglages), les effacer (suppression du compte), en recevoir une copie, limiter leur traitement ou t'y opposer. Écris à {email} ; réponse dans un délai d'un mois. Tu peux aussi introduire une plainte auprès de l'Autorité de protection des données (rue de la Presse 35, 1000 Bruxelles, <a href="https://www.autoriteprotectiondonnees.be" target="_blank" rel="noopener">autoriteprotectiondonnees.be</a>).</p>
<h2>Cookies et stockage local</h2>
<p>Yuniid utilise un seul cookie, <b>lk_session</b>, indispensable pour rester connecté (60 jours maximum). Le navigateur garde aussi tes préférences (langue, affichage, panier) dans son stockage local. Aucun cookie publicitaire, aucune mesure d'audience, aucun traceur : aucune autorisation n'est donc demandée. Les polices de caractères sont hébergées par Yuniid, sans appel à des services tiers.</p>`,
  annulation: `
<h2>Annuler une réservation</h2>
<ul><li><b>Demande en attente</b> : le locataire peut la retirer à tout moment, sans frais.</li><li><b>Réservation acceptée</b> : le locataire comme le loueur peuvent l'annuler depuis la page de la réservation, <b>jusqu'à la remise de l'objet</b>, c'est-à-dire jusqu'à l'état des lieux de départ.</li><li><b>Après la remise</b> : la location ne peut plus être annulée dans Yuniid. En cas de problème (objet non conforme, panne, dommage), écris d'abord à l'autre membre via la messagerie, puis contacte-nous si nécessaire.</li><li>Prévenir tôt est la règle de base du respect entre voisins. Des annulations répétées sans raison peuvent mener à la suspension du compte.</li></ul>
<h2>Remboursement</h2>
<ul><li>Réservation payée en ligne puis annulée : <b>remboursement complet</b>, prix et frais de service compris, quel que soit le membre qui annule.</li><li>Payée par carte ou Bancontact : le remboursement est lancé immédiatement et arrive en général sous 5 à 10 jours ouvrables, selon la banque.</li><li>Payée avec la cagnotte : l'argent revient dans la cagnotte.</li><li>Réservation non payée dans le délai : annulée automatiquement, rien n'est débité.</li><li>Caution bloquée sur la carte : elle est libérée dès l'annulation.</li></ul>
<h2>Droit de rétractation</h2>
<p>Le contrat de location est conclu entre deux particuliers. Le service d'intermédiation de Yuniid est fourni dès la confirmation de la réservation, à ta demande. Comme tu peux annuler gratuitement et être remboursé en entier jusqu'à la remise de l'objet, cette règle va au-delà de ce que prévoit la loi dans la plupart des cas.</p>
<h2>Litige sur la caution ou sur un dommage</h2>
<p>Quand la caution est bloquée sur la carte, le loueur a 48 heures après le retour pour la libérer ou en retenir une partie, avec une raison visible. Si tu n'es pas d'accord, réponds via la messagerie et écris-nous à {email} avec le numéro de la réservation : nous regardons les états des lieux et les messages pour aider à trouver une solution.</p>`,
  donnees: `
<p>Toutes les données de Yuniid sont stockées dans l'Union européenne.</p>
<h2>Où sont tes données ?</h2>
<ul><li><b>Base de données</b> (comptes, annonces, réservations, messages) : Cloudflare D1, créée en <b>juridiction UE</b>. Les données sont stockées et traitées dans l'Union européenne.</li><li><b>Photos</b> (annonces, profils, états des lieux) : Cloudflare R2, en <b>juridiction UE</b>. Les photos d'état des lieux sont privées et servies uniquement aux deux membres de la location.</li><li><b>Paiements et cagnottes</b> : Stripe Payments Europe, en Irlande.</li><li><b>Le site</b> est diffusé par le réseau de Cloudflare : chaque visite est servie par le centre de données le plus proche du visiteur, donc en Europe pour un visiteur en Belgique.</li></ul>
<h2>Sécurité</h2>
<ul><li>Connexion chiffrée (HTTPS) partout.</li><li>Mots de passe protégés par hachage avec sel (PBKDF2) : personne, même Yuniid, ne peut les lire.</li><li>Cookie de session protégé (HttpOnly, Secure, SameSite).</li><li>Aucune donnée de carte chez Yuniid ; les données d'identité de la cagnotte vont directement chez Stripe.</li><li>Pas de traceurs, pas de publicité, pas de service tiers chargé dans ta page, polices comprises.</li></ul>
<h2>Sauvegardes</h2>
<p>La base de données dispose de la restauration à un instant donné de Cloudflare (jusqu'à 30 jours en arrière), dans la même juridiction UE.</p>`,
  contact: `
<h2>Nous écrire</h2>
<p>E-mail : <b>{email}</b>. Réponse en français, en néerlandais ou en anglais, en général sous 2 jours ouvrables.</p>
<p>Pour une question sur une réservation, indique son numéro (dans l'adresse de la page, après <code>#/reservation/</code>). Pour joindre un autre membre, utilise la messagerie de Yuniid.</p>
<h2>Signaler un contenu illégal ou inapproprié</h2>
<p>Une annonce, une photo, un message ou un profil te semble illégal ou contraire aux conditions ? Utilise le lien « Signaler » sur l'annonce, ou écris à {email} en indiquant :</p>
<ul><li>l'adresse de la page ou le nom de l'annonce ou du membre ;</li><li>pourquoi le contenu te semble illégal ou contraire aux règles ;</li><li>ton nom et ton e-mail (sauf pour un signalement d'abus sur mineurs, qui peut être anonyme) ;</li><li>une déclaration que ton signalement est fait de bonne foi.</li></ul>
<p>Chaque signalement est examiné rapidement. Tu reçois une réponse, et la personne dont le contenu est retiré est informée des raisons et peut contester la décision.</p>
<h2>Urgence</h2>
<p>En cas de danger, appelle le 112. En cas de vol ou d'escroquerie, porte plainte auprès de la police locale.</p>`,
},
nl: {
  nav: { mentions: "Wettelijke vermeldingen", conditions: "Algemene voorwaarden", confidentialite: "Privacy en cookies", annulation: "Annulering en terugbetaling", donnees: "Gegevensopslag", contact: "Contact en melden" },
  title: "Juridische informatie", updated: "Laatst bijgewerkt: {d}", todo: "aan te vullen",
  mentions: `
<p>Yuniid is een online marktplaats die particulieren in België met elkaar in contact brengt om materiaal onderling te huren.</p>
<h2>Uitbater van de site</h2>
<ul><li><b>Naam:</b> {name}</li><li><b>Rechtsvorm:</b> {form}</li><li><b>Adres:</b> {address}</li><li><b>Ondernemingsnummer (KBO):</b> {bce}</li><li><b>Btw:</b> {vat}</li><li><b>E-mail:</b> {email}</li></ul>
<h2>Hosting</h2>
<p>De site en zijn gegevens worden gehost door Cloudflare, Inc. (101 Townsend Street, San Francisco, CA 94107, Verenigde Staten). De databank en de foto's worden opgeslagen in de Europese Unie (EU-jurisdictie). Zie <a href="#/legal/donnees">Gegevensopslag</a>.</p>
<h2>Betalingen</h2>
<p>Online betalingen en spaarpotten worden beheerd door Stripe Payments Europe, Limited (1 Grand Canal Street Lower, Dublin 2, Ierland), instelling voor elektronisch geld erkend door de Centrale Bank van Ierland. Yuniid bewaart nooit kaartnummers.</p>
<h2>Intellectuele eigendom</h2>
<p>De naam Yuniid, het logo, de illustraties en de code van de site behoren toe aan de uitbater. Advertenties, foto's en teksten van leden blijven hun eigendom; ze geven Yuniid het recht ze op de site te tonen zolang ze gepubliceerd zijn.</p>
<h2>Contactpunt (verordening digitale diensten)</h2>
<p>Overheden, leden en gebruikers kunnen Yuniid bereiken via {email}, in het Nederlands, Frans of Engels.</p>`,
  conditions: `
<p>Deze voorwaarden gelden voor iedereen die Yuniid gebruikt. Door een account aan te maken, aanvaard je ze.</p>
<h2>1. De rol van Yuniid</h2>
<p>Yuniid brengt mensen die materiaal uitlenen (de <b>verhuurders</b>) in contact met mensen die het tegen betaling willen lenen (de <b>huurders</b>). De huurovereenkomst wordt rechtstreeks tussen beide leden gesloten. Yuniid is geen eigenaar, verhuurder of verkoper van het materiaal: Yuniid levert de site, de berichten, de reservering, de staat van het voorwerp en de online betaling.</p>
<h2>2. Account</h2>
<ul><li><b>Yuniid is voorbehouden aan meerderjarigen (18 jaar of ouder).</b> Bij de inschrijving geeft elk lid de geboortedatum op en verklaart 18 jaar of ouder te zijn. Een minderjarige kan geen account openen; een ouder kan met een eigen account voor het kind huren of publiceren, onder eigen verantwoordelijkheid.</li><li>Vóór het eerste zoekertje, de eerste huurbeurt of het aanvaarden van een huurbeurt bevestigt elk lid één keer zijn of haar identiteit en leeftijd (identiteitsbewijs voor- en achterkant en live selfie, via Stripe). Een controle die een leeftijd onder 18 jaar toont, wordt geweigerd. Eenmalige controlekosten, vóór betaling getoond, zijn voor rekening van het lid (gratis voor de eerste 50 leden tijdens de lancering); ze worden maar één keer betaald en niet terugbetaald zodra de controle gestart is, tenzij ze door Yuniid niet kan worden afgerond. Een mislukte poging kan zonder opnieuw te betalen worden overgedaan, tot drie pogingen.</li><li>Je moet juiste gegevens opgeven (naam, gemeente, telefoon indien gevraagd).</li><li>Een account is persoonlijk. Houd je wachtwoord geheim; je bent verantwoordelijk voor wat er met je account gebeurt.</li><li>Je kunt je account altijd verwijderen via Mijn ruimte → Instellingen, als er geen lopende reservering meer is.</li></ul>
<h2>3. Advertenties</h2>
<ul><li>De verhuurder beschrijft het voorwerp, de staat, de prijs, de waarborg en de afspraken eerlijk. De foto's tonen het echte voorwerp.</li><li>Het voorwerp moet van de verhuurder zijn (of hij moet het mogen verhuren), veilig, proper en werkend zijn, met handleiding indien nodig.</li><li>Verboden: wapens, illegale, gestolen of nagemaakte voorwerpen, gevaarlijke producten, voertuigen die een inschrijving of rijbewijs vereisen, geneesmiddelen, dieren en alles wat tegen de wet ingaat.</li><li>Yuniid kan een advertentie verwijderen of een account schorsen die deze regels niet naleeft; de betrokkene krijgt de redenen van de beslissing en kan ze betwisten via {email}.</li></ul>
<h2>4. Reservering en huurovereenkomst</h2>
<ul><li>De huurder stuurt een aanvraag; de verhuurder aanvaardt of weigert ze (of ze wordt meteen aanvaard als de verhuurder direct boeken heeft aangezet).</li><li>Eens aanvaard, verbindt de huur beide leden tot de getoonde data, prijs en voorwaarden.</li><li>De huurder gebruikt het voorwerp zorgvuldig en normaal, en brengt het proper terug op de afgesproken datum, in de staat waarin hij het kreeg (normale slijtage uitgezonderd).</li><li>De staat wordt ter plaatse vastgelegd, op het moment van de overhandiging. Bij het ophalen legt alleen de huurder de staat bij vertrek vast (foto's en opmerkingen), met de overhandigingscode die de verhuurder toont. Bij de terugkeer legt alleen de verhuurder de staat bij terugkeer vast, in het bijzijn van de huurder en met de code die de huurder toont; de verhuurder controleert of het voorwerp werkt en verklaart dat het in perfecte staat en werkend teruggebracht is, of beschrijft de vastgestelde schade. Daarmee wordt de huur afgesloten. Geen enkel lid kan de staat van de ander invullen of wijzigen.</li><li>De foto's worden live genomen; Yuniid noteert het tijdstip van elke foto en verzegelt de staat na bevestiging. Niemand kan hem daarna nog wijzigen en hij dient als bewijs bij onenigheid. Om een deel van de waarborg in te houden, moet de verhuurder de schade vastgesteld hebben in de staat bij terugkeer; verklaart de verhuurder een terugkeer in perfecte staat, dan wordt de waarborg meteen vrijgegeven.</li></ul>
<h2>5. Prijs, kosten en betaling</h2>
<ul><li>De verhuurder bepaalt zijn prijs per dag. Aanvaardt de verhuurder online betaling, dan voegt Yuniid <b>{fee} %</b> servicekosten toe, betaald door de huurder, met een minimum voor kleine bedragen dat de betaalkosten dekt (bijvoorbeeld 0,50 € voor een huur van 5 €). Het totaal wordt getoond vóór de betaling. Betalen bij overhandiging is zonder kosten.</li><li>Online betalen met Bancontact, kaart of Yuniid-spaarpot, binnen de getoonde termijn (24 uur, of 3 uur als de huur vandaag of morgen begint). Zonder betaling binnen die termijn wordt de reservering automatisch geannuleerd.</li><li>Yuniid int de betaling voor rekening van de verhuurder en houdt ze bij tot het einde van de huur. De prijs gaat de dag na het einde naar de spaarpot van de verhuurder; de servicekosten gaan naar Yuniid.</li></ul>
<h2>6. Spaarpot en uitbetalingen aan verhuurders</h2>
<ul><li>Om online betalingen te ontvangen, activeert de verhuurder zijn spaarpot met zijn identiteit en IBAN. Die gegevens gaan naar Stripe, dat een betaalrekening op zijn naam opent; de antiwitwaswet verplicht deze controle. De verhuurder aanvaardt ook de <a href="https://stripe.com/nl-be/legal/connect-account" target="_blank" rel="noopener">Stripe-overeenkomst voor gekoppelde accounts</a>.</li><li>De verhuurder stort zijn spaarpot naar zijn bankrekening wanneer hij wil, of betaalt er een huur op Yuniid mee. Stripe kan een saldo dat te lang blijft staan automatisch uitbetalen.</li><li>Elke verhuurder is zelf verantwoordelijk voor de aangifte van zijn inkomsten. Waar de wet het oplegt (bijvoorbeeld de Europese richtlijn DAC7), deelt Yuniid bepaalde gegevens met de belastingdiensten.</li></ul>
<h2>7. Waarborg</h2>
<ul><li>De verhuurder kan een waarborg vragen. Standaard wordt die bij de overhandiging tussen de leden geregeld.</li><li>Kiest de verhuurder ervoor hem op de kaart van de huurder te blokkeren, dan wordt het bedrag de dag vóór de huur gereserveerd (niet gedebiteerd). Na de terugkeer heeft de verhuurder 48 uur om hem vrij te geven of een deel in te houden met een reden die de huurder ziet; zonder antwoord wordt hij automatisch vrijgegeven.</li><li>Een inhouding moet overeenkomen met echte schade, een tekort of een vertraging, zo mogelijk bewezen door de vastgelegde staat.</li></ul>
<h2>8. Annulering</h2>
<p>Zie <a href="#/legal/annulation">Annulering en terugbetaling</a>. Kort: gratis annuleren en volledige terugbetaling, kosten inbegrepen, tot het voorwerp overhandigd is.</p>
<h2>9. Schade, verlies en geschillen tussen leden</h2>
<ul><li>De huurder is verantwoordelijk voor het voorwerp van overhandiging tot terugkeer. Bij schade, verlies of diefstal vergoedt hij de verhuurder (herstelling of vervangingswaarde rekening houdend met slijtage), zo nodig boven de waarborg.</li><li>Yuniid biedt geen verzekering aan. Elk lid controleert zijn eigen verzekering (familiale aansprakelijkheid, woning).</li><li>Bij onenigheid zoeken de leden eerst in der minne een oplossing via de berichten. Yuniid kan helpen door de vastgelegde staat en de berichten te bekijken, zonder scheidsrechter of verantwoordelijk voor de uitkomst te zijn.</li></ul>
<h2>10. Aansprakelijkheid van Yuniid</h2>
<p>Yuniid treedt op als tussenpersoon en host van de inhoud die leden publiceren. Yuniid is niet aansprakelijk voor de staat, veiligheid of conformiteit van de voorwerpen, noch voor de uitvoering van de huur door de leden, behalve bij eigen fout. Yuniid doet zijn best om de site continu te laten werken, zonder dat te kunnen garanderen. Niets in deze voorwaarden beperkt de rechten die de wet aan consumenten geeft.</p>
<h2>11. Gedrag en melden</h2>
<p>Respect, eerlijkheid en stiptheid worden van iedereen verwacht. Beledigingen, fraude, misleidende advertenties en betalingen buiten Yuniid om de kosten te ontwijken zijn verboden. Illegale inhoud of inhoud in strijd met deze voorwaarden kan gemeld worden: zie <a href="#/legal/contact">Contact en melden</a>.</p>
<p><b>Reviews.</b> Na elke huurbeurt kunnen huurder en verhuurder elkaar beoordelen (1 tot 5 sterren en een commentaar), binnen 48 uur na het einde van de huur. Beide reviews worden samen gepubliceerd, of aan het einde van die termijn. Een review moet eerlijk zijn, over de werkelijke huurbeurt gaan en geen beledigingen of persoonsgegevens bevatten; Yuniid kan een review verwijderen die deze regels niet respecteert. De scores staan op het profiel, apart als verhuurder en als huurder.</p>
<h2>12. Wijzigingen</h2>
<p>Yuniid kan deze voorwaarden wijzigen. Leden worden verwittigd vóór een belangrijke wijziging ingaat; reeds aanvaarde reserveringen blijven onder de voorwaarden die golden bij hun aanvaarding.</p>
<h2>13. Toepasselijk recht en geschillen</h2>
<p>Deze voorwaarden vallen onder het Belgisch recht. Bij een geschil met Yuniid schrijf je eerst naar {email}. Je kunt ook gratis terecht bij de Consumentenombudsdienst (North Gate II, Koning Albert II-laan 8, 1000 Brussel, <a href="https://www.consumentenombudsdienst.be" target="_blank" rel="noopener">consumentenombudsdienst.be</a>). Zonder akkoord zijn de Belgische rechtbanken bevoegd; een consument kan altijd naar de rechtbank van zijn woonplaats stappen.</p>`,
  confidentialite: `
<p>Yuniid verzamelt alleen de gegevens die nodig zijn om huren tussen buren te laten werken. Geen reclame, geen verkoop van gegevens, geen trackers.</p>
<h2>Verwerkingsverantwoordelijke</h2>
<p>{name}, {address}, ondernemingsnummer {bce}. Contact voor elke vraag over je gegevens: {email}.</p>
<h2>Verwerkte gegevens, doeleinden en rechtsgronden</h2>
<ul>
<li><b>Account</b>: naam, e-mail, wachtwoord (versleuteld, nooit leesbaar), gemeente, postcode, telefoon, voorstelling, profielfoto, taal. Om je account en de huur te beheren (uitvoering van de overeenkomst).</li>
<li><b>Advertenties</b>: beschrijving, foto's, prijs, beschikbaarheid, gemeente. Openbaar, om gevonden te worden.</li>
<li><b>Bezoekersmeting</b>: bekeken pagina's, de site waarvan je komt (alleen de domeinnaam), type toestel, land en taal, zonder cookies en zonder je IP-adres op te slaan (een bezoeker telt één keer per dag). Bij het inschrijven wordt de herkomst van je eerste bezoek bij je account bewaard. Gerechtvaardigd belang: begrijpen hoe Yuniid gevonden wordt en het verbeteren.</li><li><b>Huur</b>: reserveringen, berichten tussen leden, beoordelingen, meldingen, favorieten, vastgelegde staat (foto's enkel zichtbaar voor de twee leden van de huur). Uitvoering van de overeenkomst; de vastgelegde staat dient ook als bewijs bij een geschil (gerechtvaardigd belang).</li>
<li><b>Betalingen</b>: Yuniid bewaart het bedrag, de status van de betaling en de Stripe-referenties. Kaartgegevens worden rechtstreeks bij Stripe ingevuld; Yuniid ziet ze nooit.</li>
<li><b>Spaarpot</b>: naam, geboortedatum, adres, telefoon, IBAN en, indien gevraagd, foto van het identiteitsbewijs. Die gegevens gaan rechtstreeks naar Stripe voor de opening van de betaalrekening en de controles die de antiwitwaswet oplegt (wettelijke verplichting). Yuniid bewaart geen geboortedatum, volledige IBAN of identiteitsbewijs: enkel de laatste 4 cijfers van de IBAN worden getoond.</li>
<li><b>Leeftijd en identiteitscontrole</b>: bij de inschrijving geef je je geboortedatum op, die alleen dient om te controleren dat je 18 jaar of ouder bent; ze verschijnt nooit op je profiel. Vóór het eerste zoekertje of de eerste huurbeurt fotografeert elk lid het identiteitsbewijs (voor- en achterkant) en neemt een live selfie. Die beelden en de gezichtsvergelijking (biometrisch gegeven) worden verwerkt door Stripe (Stripe Identity), dat ze volgens zijn eigen regels bewaart; Yuniid ontvangt ze nooit. Yuniid ontvangt en bewaart alleen het resultaat, de datum van de controle, de bevestigde naam (getoond aan het andere lid zodra de huurbeurt bevestigd is) en de geboortedatum van het document, die de opgegeven datum vervangt en alleen dient om te bevestigen dat je 18 jaar of ouder bent. Rechtsgrond: je uitdrukkelijke toestemming, gegeven bij het starten van de controle, de verplichting om Yuniid voor te behouden aan meerderjarigen, en het gerechtvaardigd belang van leden om te weten aan wie ze hun materiaal toevertrouwen. Je kan de verwijdering van deze gegevens vragen via {email}; je badge wordt dan ingetrokken.</li>
<li><b>Beveiliging</b>: IP-adres en technische verbindingsgegevens, om de site tegen misbruik te beschermen (gerechtvaardigd belang); het IP-adres gaat ook naar Stripe bij de aanvaarding van zijn voorwaarden.</li>
</ul>
<h2>Ontvangers en verwerkers</h2>
<ul>
<li><b>Andere leden</b>: je voornaam, gemeente, foto, advertenties en beoordelingen zijn openbaar. Je telefoonnummer wordt enkel getoond aan de persoon met wie je een bevestigde huur hebt.</li>
<li><b>Cloudflare, Inc.</b>: hosting van de site, de databank en de foto's; gegevens opgeslagen in de Europese Unie.</li>
<li><b>Stripe Payments Europe, Limited</b> (Ierland): betalingen, spaarpotten en identiteitscontrole. Stripe is ook verwerkingsverantwoordelijke voor zijn eigen wettelijke verplichtingen (<a href="https://stripe.com/nl-be/privacy" target="_blank" rel="noopener">privacybeleid van Stripe</a>).</li>
<li>Overheden, enkel wanneer de wet het oplegt.</li>
</ul>
<p>Sommige van deze dienstverleners behoren tot groepen gevestigd in de Verenigde Staten. Een eventuele doorgifte buiten de Europese Unie gebeurt met de standaardcontractbepalingen van de Europese Commissie en, waar van toepassing, het EU-VS-kader voor gegevensbescherming.</p>
<h2>Bewaartermijn</h2>
<ul><li>Account, advertenties, berichten, beoordelingen en vastgelegde staat: zolang het account bestaat. Bij verwijdering van het account worden ze gewist, foto's inbegrepen.</li><li>Inlogsessies: maximaal 60 dagen.</li><li>Boekhoudgegevens van betalingen: bewaard door Yuniid en Stripe zolang de Belgische boekhoud- en belastingwet oplegt (in principe 7 jaar).</li></ul>
<h2>Je rechten</h2>
<p>Je kunt je gegevens inzien, verbeteren (Mijn ruimte → Instellingen), wissen (account verwijderen), er een kopie van krijgen, de verwerking beperken of je ertegen verzetten. Schrijf naar {email}; antwoord binnen een maand. Je kunt ook klacht indienen bij de Gegevensbeschermingsautoriteit (Drukpersstraat 35, 1000 Brussel, <a href="https://www.gegevensbeschermingsautoriteit.be" target="_blank" rel="noopener">gegevensbeschermingsautoriteit.be</a>).</p>
<h2>Cookies en lokale opslag</h2>
<p>Yuniid gebruikt één cookie, <b>lk_session</b>, nodig om ingelogd te blijven (maximaal 60 dagen). De browser bewaart ook je voorkeuren (taal, weergave, winkelmand) in zijn lokale opslag. Geen reclamecookies, geen bezoekersmeting, geen trackers: er wordt dus geen toestemming gevraagd. De lettertypes worden door Yuniid zelf gehost, zonder externe diensten.</p>`,
  annulation: `
<h2>Een reservering annuleren</h2>
<ul><li><b>Aanvraag in afwachting</b>: de huurder kan ze altijd intrekken, zonder kosten.</li><li><b>Aanvaarde reservering</b>: zowel huurder als verhuurder kunnen ze annuleren vanaf de pagina van de reservering, <b>tot het voorwerp overhandigd is</b>, dus tot de staat bij vertrek vastgelegd is.</li><li><b>Na de overhandiging</b>: de huur kan niet meer geannuleerd worden in Yuniid. Bij een probleem (voorwerp niet conform, defect, schade) schrijf je eerst het andere lid via de berichten, en neem je zo nodig contact met ons op.</li><li>Tijdig verwittigen is de basis van respect tussen buren. Herhaalde annuleringen zonder reden kunnen tot schorsing van het account leiden.</li></ul>
<h2>Terugbetaling</h2>
<ul><li>Online betaalde reservering die geannuleerd wordt: <b>volledige terugbetaling</b>, prijs en servicekosten inbegrepen, ongeacht wie annuleert.</li><li>Betaald met kaart of Bancontact: de terugbetaling vertrekt meteen en komt meestal binnen 5 tot 10 werkdagen aan, afhankelijk van de bank.</li><li>Betaald met de spaarpot: het geld komt terug in de spaarpot.</li><li>Reservering niet betaald binnen de termijn: automatisch geannuleerd, er wordt niets gedebiteerd.</li><li>Waarborg geblokkeerd op de kaart: wordt vrijgegeven bij de annulering.</li></ul>
<h2>Herroepingsrecht</h2>
<p>De huurovereenkomst wordt gesloten tussen twee particulieren. De bemiddelingsdienst van Yuniid wordt op jouw vraag geleverd vanaf de bevestiging van de reservering. Omdat je gratis kunt annuleren en volledig terugbetaald wordt tot de overhandiging, gaat deze regel in de meeste gevallen verder dan wat de wet voorziet.</p>
<h2>Geschil over de waarborg of schade</h2>
<p>Is de waarborg op de kaart geblokkeerd, dan heeft de verhuurder na de terugkeer 48 uur om hem vrij te geven of een deel in te houden, met een zichtbare reden. Ben je het niet eens, antwoord dan via de berichten en schrijf ons op {email} met het nummer van de reservering: we bekijken de vastgelegde staat en de berichten om te helpen een oplossing te vinden.</p>`,
  donnees: `
<p>Alle gegevens van Yuniid worden opgeslagen in de Europese Unie.</p>
<h2>Waar staan je gegevens?</h2>
<ul><li><b>Databank</b> (accounts, advertenties, reserveringen, berichten): Cloudflare D1, aangemaakt in <b>EU-jurisdictie</b>. De gegevens worden in de Europese Unie opgeslagen en verwerkt.</li><li><b>Foto's</b> (advertenties, profielen, vastgelegde staat): Cloudflare R2, in <b>EU-jurisdictie</b>. De foto's van de vastgelegde staat zijn privé en worden enkel aan de twee leden van de huur getoond.</li><li><b>Betalingen en spaarpotten</b>: Stripe Payments Europe, in Ierland.</li><li><b>De site</b> wordt verspreid via het netwerk van Cloudflare: elk bezoek wordt bediend door het dichtstbijzijnde datacenter, dus in Europa voor een bezoeker in België.</li></ul>
<h2>Beveiliging</h2>
<ul><li>Versleutelde verbinding (HTTPS) overal.</li><li>Wachtwoorden beschermd met gezouten hashing (PBKDF2): niemand, ook Yuniid niet, kan ze lezen.</li><li>Beveiligde sessiecookie (HttpOnly, Secure, SameSite).</li><li>Geen kaartgegevens bij Yuniid; de identiteitsgegevens van de spaarpot gaan rechtstreeks naar Stripe.</li><li>Geen trackers, geen reclame, geen externe dienst in je pagina, lettertypes inbegrepen.</li></ul>
<h2>Back-ups</h2>
<p>De databank heeft het tijdsherstel van Cloudflare (tot 30 dagen terug), in dezelfde EU-jurisdictie.</p>`,
  contact: `
<h2>Schrijf ons</h2>
<p>E-mail: <b>{email}</b>. Antwoord in het Nederlands, Frans of Engels, meestal binnen 2 werkdagen.</p>
<p>Voor een vraag over een reservering vermeld je het nummer ervan (in het adres van de pagina, na <code>#/reservation/</code>). Om een ander lid te bereiken, gebruik je de berichten van Yuniid.</p>
<h2>Illegale of ongepaste inhoud melden</h2>
<p>Lijkt een advertentie, foto, bericht of profiel illegaal of in strijd met de voorwaarden? Gebruik de link „Melden" op de advertentie, of schrijf naar {email} met:</p>
<ul><li>het adres van de pagina of de naam van de advertentie of het lid;</li><li>waarom de inhoud volgens jou illegaal of in strijd met de regels is;</li><li>je naam en e-mail (behalve bij een melding van misbruik van minderjarigen, die anoniem mag);</li><li>een verklaring dat je melding te goeder trouw is.</li></ul>
<p>Elke melding wordt snel bekeken. Je krijgt een antwoord, en wie inhoud verwijderd ziet, krijgt de redenen en kan de beslissing betwisten.</p>
<h2>Noodgeval</h2>
<p>Bij gevaar bel je 112. Bij diefstal of oplichting dien je klacht in bij de lokale politie.</p>`,
},
en: {
  nav: { mentions: "Legal notice", conditions: "Terms and conditions", confidentialite: "Privacy and cookies", annulation: "Cancellation and refunds", donnees: "Data hosting", contact: "Contact and reporting" },
  title: "Legal information", updated: "Last updated: {d}", todo: "to be completed",
  mentions: `
<p>Yuniid is an online marketplace that connects private individuals in Belgium so they can rent equipment to each other.</p>
<h2>Site operator</h2>
<ul><li><b>Name:</b> {name}</li><li><b>Legal form:</b> {form}</li><li><b>Address:</b> {address}</li><li><b>Company number (BCE/KBO):</b> {bce}</li><li><b>VAT:</b> {vat}</li><li><b>Email:</b> {email}</li></ul>
<h2>Hosting</h2>
<p>The site and its data are hosted by Cloudflare, Inc. (101 Townsend Street, San Francisco, CA 94107, United States). The database and photos are stored in the European Union (EU jurisdiction). See <a href="#/legal/donnees">Data hosting</a>.</p>
<h2>Payments</h2>
<p>Online payments and wallets are handled by Stripe Payments Europe, Limited (1 Grand Canal Street Lower, Dublin 2, Ireland), an electronic money institution authorised by the Central Bank of Ireland. Yuniid never stores card numbers.</p>
<h2>Intellectual property</h2>
<p>The Yuniid name, logo, illustrations and site code belong to the operator. Listings, photos and texts posted by members remain theirs; they grant Yuniid the right to display them on the site while they are published.</p>
<h2>Point of contact (Digital Services Act)</h2>
<p>Authorities, members and users can reach Yuniid at {email}, in English, French or Dutch.</p>`,
  conditions: `
<p>These terms apply to everyone who uses Yuniid. By creating an account, you accept them.</p>
<h2>1. Yuniid's role</h2>
<p>Yuniid connects people who lend equipment (<b>owners</b>) with people who want to borrow it for a fee (<b>renters</b>). The rental contract is made directly between the two members. Yuniid is not the owner, lessor or seller of the equipment: Yuniid provides the site, messaging, booking, condition checks and online payment.</p>
<h2>2. Account</h2>
<ul><li><b>Yuniid is for adults only (18 or over).</b> When signing up, each member gives their date of birth and confirms they are 18 or over. A minor cannot open an account; a parent can rent or list for their child from their own account, under their responsibility.</li><li>Before their first listing, first rental or accepting a rental, each member verifies their identity and age once (ID front and back and a live selfie, via Stripe). A check showing an age under 18 is refused. A one-time verification fee, shown before payment, is paid by the member (free for the first 50 members during the launch); it is paid only once and is not refundable once the check has started, unless it cannot be completed because of Yuniid. A failed attempt can be retried without paying again, up to three attempts.</li><li>You must give accurate information (name, town, phone if asked).</li><li>An account is personal. Keep your password secret; you are responsible for what happens with your account.</li><li>You can delete your account at any time from My space → Settings, once no booking is in progress.</li></ul>
<h2>3. Listings</h2>
<ul><li>The owner describes the item, its condition, price, deposit and handover terms honestly. Photos must show the real item.</li><li>The item must belong to the owner (or the owner must be entitled to rent it out), and be safe, clean and working, with its manual if needed.</li><li>Forbidden: weapons, illegal, stolen or counterfeit goods, dangerous products, vehicles requiring registration or a licence, medicines, animals, and anything unlawful.</li><li>Yuniid may remove a listing or suspend an account that breaks these rules; the person concerned receives the reasons for the decision and can contest it by writing to {email}.</li></ul>
<h2>4. Booking and rental contract</h2>
<ul><li>The renter sends a request; the owner accepts or declines it (or it is accepted immediately if the owner turned on instant booking).</li><li>Once accepted, the rental binds both members to the dates, price and terms shown.</li><li>The renter uses the item carefully and normally, and returns it clean, on the agreed date, in the condition received (normal wear excepted).</li><li>Checks are done on site, at the moment of handover. At pickup, only the renter records the pickup check (photos and remarks), entering the handover code shown by the owner. At return, only the owner records the return check, with the renter present and using the code the renter shows; the owner checks the item works and certifies it was returned in perfect working order, or describes the damage found. This closes the rental. No member can fill in or change the other's check.</li><li>Photos are taken live; Yuniid records the time of each photo and seals the check once confirmed. Nobody can change it afterwards and it serves as evidence in case of disagreement. To keep part of the deposit, the owner must have noted the damage in the return check; if the owner certifies a return in perfect condition, the deposit is released at once.</li></ul>
<h2>5. Price, fees and payment</h2>
<ul><li>The owner sets a daily price. When the owner accepts online payment, Yuniid adds a <b>{fee} %</b> service fee paid by the renter, with a minimum for small amounts that covers payment costs (for example 0.50 € for a 5 € rental). The total is shown before payment. Paying in person carries no fee.</li><li>Online payment by Bancontact, card or Yuniid wallet, within the time shown (24 hours, or 3 hours if the rental starts today or tomorrow). Without payment in that time, the booking is cancelled automatically.</li><li>Yuniid collects the payment on the owner's behalf and holds it until the rental ends. The price goes into the owner's wallet the day after the end; the service fee goes to Yuniid.</li></ul>
<h2>6. Wallet and payouts to owners</h2>
<ul><li>To receive online payments, the owner turns on their wallet by giving their identity and IBAN. These details are sent to Stripe, which opens a payment account in their name; anti-money-laundering law requires this check. The owner also accepts the <a href="https://stripe.com/legal/connect-account" target="_blank" rel="noopener">Stripe Connected Account Agreement</a>.</li><li>The owner sends their wallet to their bank account whenever they like, or uses it to pay for a rental on Yuniid. Stripe may automatically pay out a balance left too long.</li><li>Each owner is responsible for declaring their income. Where the law requires it (for example the EU DAC7 directive), Yuniid reports certain information to the tax authorities.</li></ul>
<h2>7. Deposit</h2>
<ul><li>The owner may ask for a deposit. By default, it is settled at handover between the members.</li><li>If the owner chooses to hold it on the renter's card, the amount is reserved (not charged) the day before the rental. After the return, the owner has 48 hours to release it or keep part of it with a reason the renter can see; without an answer, it is released automatically.</li><li>A deduction must match real damage, a missing part or a delay, proven where possible by the condition checks.</li></ul>
<h2>8. Cancellation</h2>
<p>See <a href="#/legal/annulation">Cancellation and refunds</a>. In short: free cancellation and a full refund, fees included, until the item is handed over.</p>
<h2>9. Damage, loss and disputes between members</h2>
<ul><li>The renter is responsible for the item from handover to return. In case of damage, loss or theft, they compensate the owner (repair or replacement value allowing for wear), beyond the deposit if needed.</li><li>Yuniid does not offer insurance. Each member checks their own insurance (personal liability, home).</li><li>In case of disagreement, members first try to settle it amicably through messaging. Yuniid can help by reviewing the condition checks and messages, without acting as arbitrator or being responsible for the outcome.</li></ul>
<h2>10. Yuniid's liability</h2>
<p>Yuniid acts as an intermediary and host of the content members publish. Yuniid is not liable for the condition, safety or conformity of items, nor for how members carry out rentals, except where Yuniid is at fault. Yuniid does its best to keep the site running continuously but cannot guarantee it. Nothing in these terms limits the rights the law gives consumers.</p>
<h2>11. Conduct and reporting</h2>
<p>Respect, honesty and punctuality are expected from everyone. Insults, fraud, misleading listings and payments outside Yuniid to avoid fees are forbidden. Illegal content or content breaking these terms can be reported: see <a href="#/legal/contact">Contact and reporting</a>.</p>
<p><b>Reviews.</b> After each rental, the renter and the owner can rate each other (1 to 5 stars and a comment) within 48 hours of the end of the rental. Both reviews are published together, or when that window ends. A review must be honest, be about the rental that actually took place and contain no insults or personal data; Yuniid may remove a review that breaks these rules. Ratings are shown on the profile, separately as an owner and as a renter.</p>
<h2>12. Changes</h2>
<p>Yuniid may change these terms. Members are notified before a significant change takes effect; bookings already accepted remain under the terms in force when they were accepted.</p>
<h2>13. Governing law and disputes</h2>
<p>These terms are governed by Belgian law. In a dispute with Yuniid, write to {email} first. You can also contact the Belgian Consumer Mediation Service free of charge (North Gate II, Boulevard du Roi Albert II 8, 1000 Brussels, <a href="https://www.consumentenombudsdienst.be/en" target="_blank" rel="noopener">consumentenombudsdienst.be/en</a>). Failing agreement, the Belgian courts have jurisdiction; a consumer can always go to the court of their home town.</p>`,
  confidentialite: `
<p>Yuniid only collects the data needed to make renting between neighbours work. No advertising, no data selling, no trackers.</p>
<h2>Data controller</h2>
<p>{name}, {address}, company number {bce}. Contact for any question about your data: {email}.</p>
<h2>Data processed, purposes and legal bases</h2>
<ul>
<li><b>Account</b>: name, email, password (hashed, never readable), town, postcode, phone, bio, profile photo, language. To manage your account and rentals (performance of the contract).</li>
<li><b>Listings</b>: description, photos, price, availability, town. Public, so they can be found.</li>
<li><b>Audience measurement</b>: pages viewed, the site you came from (domain name only), device type, country and language, without cookies and without storing your IP address (a visitor is counted once per day). On sign-up, where your first visit came from is kept with your account. Legitimate interest: understanding how people find Yuniid and improving it.</li><li><b>Rentals</b>: bookings, messages between members, reviews, notifications, favourites, condition checks (photos visible only to the two members of the rental). Performance of the contract; condition checks also serve as evidence in a dispute (legitimate interest).</li>
<li><b>Payments</b>: Yuniid records the amount, payment status and Stripe references. Card details are entered directly with Stripe; Yuniid never sees them.</li>
<li><b>Wallet</b>: name, date of birth, address, phone, IBAN and, if requested, a photo of the ID document. These go directly to Stripe to open the payment account and for the checks required by anti-money-laundering law (legal obligation). Yuniid keeps neither the date of birth, the full IBAN nor the ID document: only the last 4 digits of the IBAN are shown.</li>
<li><b>Age and identity check</b>: when signing up, you give your date of birth, used only to check you are 18 or over; it never appears on your profile. Before their first listing or first rental, each member photographs their ID (front and back) and takes a live selfie. These images and the face comparison (biometric data) are processed by Stripe (Stripe Identity), which keeps them under its own rules; Yuniid never receives them. Yuniid only receives and keeps the result, the date of the check, the verified name (shown to the other member once the rental is confirmed) and the date of birth read on the document, which replaces the one you gave and is only used to confirm you are 18 or over. Legal basis: your explicit consent, given when you start the check, the obligation to keep Yuniid for adults, and members' legitimate interest in knowing who they deal with. You can ask for this data to be deleted by writing to {email}; your badge is then removed.</li>
<li><b>Security</b>: IP address and technical connection data, to protect the site against abuse (legitimate interest); the IP address is also sent to Stripe when its terms are accepted.</li>
</ul>
<h2>Recipients and processors</h2>
<ul>
<li><b>Other members</b>: your first name, town, photo, listings and reviews are public. Your phone number is only shown to the person you have a confirmed rental with.</li>
<li><b>Cloudflare, Inc.</b>: hosting of the site, database and photos; data stored in the European Union.</li>
<li><b>Stripe Payments Europe, Limited</b> (Ireland): payments, wallets and identity checks. Stripe also acts as controller for its own legal obligations (<a href="https://stripe.com/privacy" target="_blank" rel="noopener">Stripe's privacy policy</a>).</li>
<li>Authorities, only when the law requires it.</li>
</ul>
<p>Some of these providers belong to groups based in the United States. Any transfer outside the European Union is covered by the European Commission's standard contractual clauses and, where applicable, the EU–US Data Privacy Framework.</p>
<h2>Retention</h2>
<ul><li>Account, listings, messages, reviews and condition checks: as long as the account exists. When the account is deleted, they are erased, photos included.</li><li>Login sessions: 60 days at most.</li><li>Payment accounting records: kept by Yuniid and Stripe for the period required by Belgian accounting and tax law (in principle 7 years).</li></ul>
<h2>Your rights</h2>
<p>You can access your data, correct it (My space → Settings), erase it (delete your account), get a copy, restrict its processing or object to it. Write to {email}; reply within one month. You can also lodge a complaint with the Belgian Data Protection Authority (Rue de la Presse 35, 1000 Brussels, <a href="https://www.dataprotectionauthority.be" target="_blank" rel="noopener">dataprotectionauthority.be</a>).</p>
<h2>Cookies and local storage</h2>
<p>Yuniid uses a single cookie, <b>lk_session</b>, needed to stay logged in (60 days at most). Your browser also keeps your preferences (language, display, cart) in its local storage. No advertising cookies, no audience measurement, no trackers: so no consent is asked. Fonts are hosted by Yuniid itself, with no third-party service.</p>`,
  annulation: `
<h2>Cancelling a booking</h2>
<ul><li><b>Pending request</b>: the renter can withdraw it at any time, free of charge.</li><li><b>Accepted booking</b>: both renter and owner can cancel it from the booking page, <b>until the item is handed over</b>, that is until the pickup check.</li><li><b>After handover</b>: the rental can no longer be cancelled in Yuniid. If there's a problem (item not as described, breakdown, damage), first write to the other member through messaging, then contact us if needed.</li><li>Giving early notice is basic respect between neighbours. Repeated cancellations without reason can lead to account suspension.</li></ul>
<h2>Refunds</h2>
<ul><li>Booking paid online then cancelled: <b>full refund</b>, price and service fee included, whoever cancels.</li><li>Paid by card or Bancontact: the refund starts immediately and usually arrives within 5 to 10 business days, depending on the bank.</li><li>Paid with the wallet: the money goes back into the wallet.</li><li>Booking not paid in time: cancelled automatically, nothing is charged.</li><li>Deposit held on the card: released on cancellation.</li></ul>
<h2>Right of withdrawal</h2>
<p>The rental contract is made between two private individuals. Yuniid's intermediation service is provided, at your request, as soon as the booking is confirmed. Since you can cancel free of charge and get a full refund until handover, this rule goes beyond what the law provides in most cases.</p>
<h2>Dispute about the deposit or damage</h2>
<p>When the deposit is held on the card, the owner has 48 hours after the return to release it or keep part of it, with a visible reason. If you disagree, reply through messaging and write to us at {email} with the booking number: we review the condition checks and messages to help find a solution.</p>`,
  donnees: `
<p>All Yuniid data is stored in the European Union.</p>
<h2>Where is your data?</h2>
<ul><li><b>Database</b> (accounts, listings, bookings, messages): Cloudflare D1, created in the <b>EU jurisdiction</b>. Data is stored and processed in the European Union.</li><li><b>Photos</b> (listings, profiles, condition checks): Cloudflare R2, in the <b>EU jurisdiction</b>. Condition-check photos are private and only served to the two members of the rental.</li><li><b>Payments and wallets</b>: Stripe Payments Europe, in Ireland.</li><li><b>The site</b> is delivered through Cloudflare's network: each visit is served by the data centre nearest the visitor, so in Europe for a visitor in Belgium.</li></ul>
<h2>Security</h2>
<ul><li>Encrypted connection (HTTPS) everywhere.</li><li>Passwords protected by salted hashing (PBKDF2): nobody, Yuniid included, can read them.</li><li>Protected session cookie (HttpOnly, Secure, SameSite).</li><li>No card data at Yuniid; wallet identity data goes directly to Stripe.</li><li>No trackers, no ads, no third-party service loaded in your page, fonts included.</li></ul>
<h2>Backups</h2>
<p>The database has Cloudflare's point-in-time recovery (up to 30 days back), in the same EU jurisdiction.</p>`,
  contact: `
<h2>Write to us</h2>
<p>Email: <b>{email}</b>. Replies in English, French or Dutch, usually within 2 business days.</p>
<p>For a question about a booking, include its number (in the page address, after <code>#/reservation/</code>). To reach another member, use Yuniid's messaging.</p>
<h2>Report illegal or inappropriate content</h2>
<p>Does a listing, photo, message or profile seem illegal or against the terms? Use the "Report" link on the listing, or write to {email} with:</p>
<ul><li>the page address or the name of the listing or member;</li><li>why you believe the content is illegal or breaks the rules;</li><li>your name and email (except for reports of child abuse, which can be anonymous);</li><li>a statement that your report is made in good faith.</li></ul>
<p>Every report is reviewed promptly. You get a reply, and anyone whose content is removed is told why and can contest the decision.</p>
<h2>Emergency</h2>
<p>In danger, call 112. For theft or fraud, file a complaint with the local police.</p>`,
},
};
