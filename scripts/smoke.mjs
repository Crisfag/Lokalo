// Test de bout en bout contre un serveur local : node scripts/smoke.mjs [http://127.0.0.1:8787]
// Crée des comptes et des annonces de démonstration, puis déroule une location complète.
const BASE = process.argv[2] || "http://127.0.0.1:8787";
const tz = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels" }).format(new Date());
const add = (d, n) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
let ok = 0;
const check = (cond, label) => { if (!cond) { console.error("ÉCHEC :", label); process.exit(1); } ok++; console.log("✓", label); };

function client() {
  let cookie = "";
  return async (path, { method = "GET", json, raw, type } = {}) => {
    const headers = { cookie };
    if (json !== undefined) headers["content-type"] = "application/json";
    if (raw) headers["content-type"] = type;
    const r = await fetch(BASE + path, { method, headers, body: json !== undefined ? JSON.stringify(json) : raw });
    const sc = r.headers.get("set-cookie"); if (sc) cookie = sc.split(";")[0];
    return { status: r.status, data: await r.json().catch(() => null) };
  };
}
const stamp = Date.now().toString(36);
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
// État des lieux au retrait, en une photo, tout est en ordre.
// Code de remise : affiché par le propriétaire au retrait, par la personne qui loue au retour.
const codeOf = async (c, id, kind) => (await c(`/api/bookings/${id}/handover/${kind}`, { method: "POST", json: {} })).data.code;
const pickupCheck = async (c, owner, id) => {
  const ph = await c(`/api/bookings/${id}/checks/pickup/photo`, { method: "POST", raw: png, type: "image/png" });
  return c(`/api/bookings/${id}/checks/pickup`, { method: "POST", json: { ok: true, remarks: "", photos: [ph.data.photo], code: await codeOf(owner, id, "pickup") } });
};
// État des lieux au retour, sur place : le propriétaire certifie.
const returnCheck = async (owner, renter, id, ok = true, remarks = "") => {
  const ph = await owner(`/api/bookings/${id}/checks/return/photo`, { method: "POST", raw: png, type: "image/png" });
  return owner(`/api/bookings/${id}/checks/return`, { method: "POST", json: { ok, remarks, photos: [ph.data.photo], certify: true, code: await codeOf(renter, id, "return") } });
};
const anne = client(), bert = client();
const T = tz(), TM = add(T, 1);

check((await anne("/api/auth/signup", { method: "POST", json: { birth_date: "1990-05-12", adult: true, email: `anne.${stamp}@exemple.be`, password: "motdepasse1", name: "Anne Dubois", city: "Namur", postal_code: "5000" } })).status === 201, "inscription Anne");
check((await bert("/api/auth/signup", { method: "POST", json: { birth_date: "1990-05-12", adult: true, email: `bert.${stamp}@exemple.be`, password: "wachtwoord1", name: "Bert Peeters", city: "Gent", postal_code: "9000", lang: "nl" } })).status === 201, "inscription Bert");
check((await bert("/api/auth/signup", { method: "POST", json: { birth_date: "1990-05-12", adult: true, email: `bert.${stamp}@exemple.be`, password: "wachtwoord1", name: "X" } })).data.error === "email_taken", "e-mail déjà pris refusé");
{ // Majorité : moins de 18 ans, case pas cochée, date impossible → refusés.
  const ado = client(), tryS = (extra) => ado("/api/auth/signup", { method: "POST", json: { email: `ado.${stamp}@exemple.be`, password: "motdepasse1", name: "Ado", ...extra } });
  const yr = new Date().getFullYear();
  check((await tryS({ birth_date: `${yr - 17}-01-01`, adult: true })).data.error === "underage", "inscription refusée avant 18 ans");
  check((await tryS({ birth_date: "1990-05-12" })).data.error === "adult_needed", "case « 18 ans ou plus » obligatoire");
  check((await tryS({ birth_date: "1990-02-30", adult: true })).data.error === "bad_birth", "date de naissance impossible refusée");
  check((await tryS({ adult: true })).data.error === "bad_birth", "date de naissance obligatoire");
  const me = await anne("/api/me");
  check(me.data.identity && me.data.identity.birth_needed === false, "majorité enregistrée à l'inscription");
  check((await anne("/api/me/birth", { method: "PUT", json: { birth_date: `${yr - 10}-01-01`, adult: true } })).data.error === "underage", "déclaration de mineur refusée");
}
check((await anne("/api/me")).data.user.name === "Anne Dubois", "session active");
await anne("/api/me", { method: "PUT", json: { name: "Anne Dubois", city: "Namur", postal_code: "5000", phone: "0470 12 34 56", bio: "Jardinière du dimanche.", lang: "fr" } });

const demo = [
  [anne, { title: "Taille-haie électrique Bosch 60 cm", category: "garden", price_day: 8, deposit: 50, city: "Namur", postal_code: "5000", description: "Lame de 60 cm, rallonge de 20 m fournie.\nIdéal pour haies jusqu'à 2 m.", last_minute: true, auto_promo: 20 }],
  [anne, { title: "Nettoyeur haute pression Kärcher K5", category: "cleaning", price_day: 15, deposit: 80, city: "Namur", postal_code: "5000", last_minute: true }],
  [anne, { title: "Tonnelle pliante 3 × 6 m", category: "party", price_day: 25, deposit: 100, city: "Jambes", postal_code: "5100", min_days: 2, instant_book: true }],
  [bert, { title: "Boormachine Makita met klopfunctie", category: "diy", price_day: 6, deposit: 30, city: "Gent", postal_code: "9000", last_minute: true }],
  [bert, { title: "Aanhangwagen 750 kg", category: "moving", price_day: 30, deposit: 150, city: "Gent", postal_code: "9050" }],
  [bert, { title: "Verticuteermachine", category: "garden", price_day: 12, deposit: 40, city: "Aalst", postal_code: "9300", auto_promo: 15 }],
  [anne, { title: "Échelle télescopique 3,8 m", category: "diy", price_day: 0, deposit: 20, city: "Namur", postal_code: "5000" }],
  [bert, { title: "Tente familiale 6 places", category: "camping", price_day: 18, deposit: 60, city: "Brugge", postal_code: "8000" }],
];
const ids = [];
for (const [who, it] of demo) { const r = await who("/api/items", { method: "POST", json: it }); check(r.status === 201, "annonce : " + it.title); ids.push(r.data.id); }
check((await anne("/api/items", { method: "POST", json: { title: "X", category: "diy", postal_code: "123" } })).status === 400, "annonce invalide refusée");
check((await bert(`/api/items/${ids[0]}`, { method: "PUT", json: demo[0][1] })).status === 403, "pas de modification de l'annonce d'autrui");

// Promo manuelle sur le Kärcher demain, indisponibilité dans 3 jours.
check((await anne(`/api/items/${ids[1]}/promos`, { method: "POST", json: { start_day: TM, end_day: TM, percent: 30 } })).status === 201, "promo -30% demain");
check((await anne(`/api/items/${ids[1]}/blocks`, { method: "PUT", json: { add: [add(T, 3)] } })).status === 200, "jour bloqué");

const deals = (await bert("/api/deals")).data.items;
check(deals.some((d) => d.id === ids[1] && d.promo_tomorrow === 30), "Kärcher dans les bons plans (-30% demain)");
check(deals.some((d) => d.id === ids[0] && d.promo_today === 20), "taille-haie en promo automatique aujourd'hui");

const s = (await bert("/api/items?category=garden&province=NAM")).data;
check(s.items.some((i) => i.id === ids[0]) && s.items.every((i) => i.category === "garden" && i.province === "NAM"), "recherche jardin + province de Namur");
check((await bert(`/api/items?start=${add(T, 3)}`)).data.items.every((i) => i.id !== ids[1]), "jour bloqué exclu de la recherche par dates");

const q = (await bert(`/api/items/${ids[1]}/quote?start=${TM}&end=${add(T, 2)}`)).data;
check(q.quote.total === 1050 + 1500 && q.quote.discount === 450, "devis : 10,50 € demain (promo) + 15 € = 25,50 €");

// Réservation dernière minute avec validation par Anne.
const b1 = await bert("/api/bookings", { method: "POST", json: { item_id: ids[1], start_day: TM, end_day: add(T, 2), message: "Bonjour, pour ma terrasse !" } });
check(b1.status === 201 && b1.data.status === "pending", "demande de location (en attente)");
check((await bert("/api/bookings", { method: "POST", json: { item_id: ids[1], start_day: TM, end_day: TM } })).data.error === "already_requested", "double demande refusée");
check((await bert("/api/bookings", { method: "POST", json: { item_id: ids[1], start_day: add(T, 3), end_day: add(T, 3) } })).data.error === "unavailable", "jour bloqué non réservable");
const me = (await anne("/api/me")).data;
check(me.pending === 1 && me.unread === 1, "Anne voit 1 demande et 1 message non lu");
const view1 = (await anne(`/api/bookings/${b1.data.id}`)).data;
check(view1.other.phone === null, "coordonnées masquées avant confirmation");
check((await bert(`/api/bookings/${b1.data.id}/action`, { method: "POST", json: { action: "accept" } })).status === 400, "le locataire ne peut pas accepter");
check((await anne(`/api/bookings/${b1.data.id}/action`, { method: "POST", json: { action: "accept" } })).data.status === "accepted", "Anne accepte");
const view2 = (await bert(`/api/bookings/${b1.data.id}`)).data;
check(view2.other.phone === "0470 12 34 56", "coordonnées visibles après confirmation");
check(!("email" in view2.other), "l'e-mail n'est jamais montré à l'autre membre");
check("pay_online" in view2.booking, "mode de paiement transmis à l'écran");
check((await bert(`/api/bookings/${b1.data.id}/messages`, { method: "POST", json: { body: "Merci ! Je passe vers 9 h." } })).status === 201, "message envoyé");
check((await anne("/api/bookings?role=owner")).data.bookings[0].unread === 1, "message non lu côté Anne");
const cal = (await bert(`/api/items/${ids[1]}`)).data.calendar;
check(cal.find((c) => c.day === TM).state === "booked", "calendrier : demain réservé");

// Réservation immédiate (tonnelle) puis tentative sur les mêmes dates.
const b2 = await bert("/api/bookings", { method: "POST", json: { item_id: ids[2], start_day: add(T, 7), end_day: add(T, 8) } });
check(b2.data.status === "accepted", "réservation immédiate confirmée");
const carl = client();
await carl("/api/auth/signup", { method: "POST", json: { birth_date: "1990-05-12", adult: true, email: `carl.${stamp}@exemple.be`, password: "password12", name: "Carl" } });
check((await carl("/api/bookings", { method: "POST", json: { item_id: ids[2], start_day: add(T, 8), end_day: add(T, 9) } })).data.error === "unavailable", "chevauchement refusé");
check((await carl("/api/bookings", { method: "POST", json: { item_id: ids[2], start_day: add(T, 20), end_day: add(T, 20) } })).data.error === "min_days", "durée minimum respectée");

// Fin de location et avis.
check((await anne(`/api/bookings/${b1.data.id}/review`, { method: "POST", json: { rating: 5 } })).data.error === "not_completed", "pas d'avis avant la fin");
// Location en cours depuis aujourd'hui : on la clôture.
const b3 = await carl("/api/bookings", { method: "POST", json: { item_id: ids[0], start_day: T, end_day: T, message: "Urgent, haie à finir ce soir" } });
check(b3.data.status === "pending", "demande pour aujourd'hui (dernière minute)");
check((await carl(`/api/bookings/${b3.data.id}`)).data.booking.last_minute === 1, "marquée dernière minute");
check((await carl(`/api/bookings/${b3.data.id}/checks/pickup/photo`, { method: "POST", raw: png, type: "image/png" })).status === 400, "pas d'état des lieux avant confirmation");
await anne(`/api/bookings/${b3.data.id}/action`, { method: "POST", json: { action: "accept" } });

// État des lieux en photos au retrait (locataire) et au retour (propriétaire).
check((await anne(`/api/bookings/${b3.data.id}/checks/pickup/photo`, { method: "POST", raw: png, type: "image/png" })).status === 400, "état des lieux au retrait : seulement la personne qui loue");
check((await carl(`/api/bookings/${b3.data.id}/action`, { method: "POST", json: { action: "complete" } })).data.error === "return_check_needed", "le retour ne se confirme que par l'état des lieux du propriétaire");
check((await carl(`/api/bookings/${b3.data.id}`)).data.can_check.pickup === true, "état des lieux proposé le jour du retrait");
const ph1 = await carl(`/api/bookings/${b3.data.id}/checks/pickup/photo`, { method: "POST", raw: png, type: "image/png" });
const ph2 = await carl(`/api/bookings/${b3.data.id}/checks/pickup/photo`, { method: "POST", raw: png, type: "image/png" });
check(ph1.status === 201 && /^[a-z0-9]+\.png$/.test(ph1.data.photo) && ph2.status === 201, "photos envoyées");
check((await carl(`/api/bookings/${b3.data.id}/checks/pickup/photo`, { method: "POST", raw: Buffer.from("pas une image"), type: "text/plain" })).data.error === "bad_image", "fichier qui n'est pas une image refusé");
check((await carl(`/api/bookings/${b3.data.id}/checks/pickup`, { method: "POST", json: { ok: true, photos: [] } })).data.error === "check_photo_needed", "au moins une photo");
check((await carl(`/api/bookings/${b3.data.id}/checks/pickup`, { method: "POST", json: { ok: false, remarks: "", photos: [ph1.data.photo] } })).data.error === "check_remarks_needed", "défauts : remarque obligatoire");
check((await carl(`/api/bookings/${b3.data.id}/checks/pickup`, { method: "POST", json: { ok: true, photos: ["inconnue.png"] } })).data.error === "bad_image", "photo inconnue refusée");
const ckBody = { ok: false, remarks: "Griffure sur le côté droit, coin avant abîmé.", photos: [ph1.data.photo] };
check((await carl(`/api/bookings/${b3.data.id}/checks/pickup`, { method: "POST", json: ckBody })).data.error === "code_needed", "sans code de remise : refusé");
check((await carl(`/api/bookings/${b3.data.id}/handover/pickup`, { method: "POST", json: {} })).data.error === "not_allowed", "le locataire n'affiche pas le code de retrait");
const code3 = await codeOf(anne, b3.data.id, "pickup");
check(/^\d{6}$/.test(code3) && (await anne(`/api/bookings/${b3.data.id}`)).data.my_code.code === code3, "Anne affiche un code de remise à 6 chiffres");
check(!JSON.stringify((await carl(`/api/bookings/${b3.data.id}`)).data).includes(code3) && !JSON.stringify((await carl("/api/bookings?role=renter")).data).includes(code3), "le code n'est jamais envoyé à Carl");
check((await carl(`/api/bookings/${b3.data.id}/checks/pickup`, { method: "POST", json: { ...ckBody, code: code3 === "000000" ? "111111" : "000000" } })).data.error === "bad_code", "mauvais code refusé");
const ck = await carl(`/api/bookings/${b3.data.id}/checks/pickup`, { method: "POST", json: { ...ckBody, code: code3 } });
check(ck.status === 201, "état des lieux au retrait validé, avec remarques");
check((await carl(`/api/bookings/${b3.data.id}/checks/pickup`, { method: "POST", json: { ok: true, photos: [ph1.data.photo] } })).data.error === "check_done", "état des lieux non modifiable");
const av3 = (await anne(`/api/bookings/${b3.data.id}`)).data;
check(av3.checks.length === 1 && av3.checks[0].kind === "pickup" && av3.checks[0].ok === false && av3.checks[0].remarks.startsWith("Griffure") && av3.checks[0].photos.join() === ph1.data.photo, "Anne voit l'état des lieux, ses remarques et la photo");
const phr = await fetch(BASE + `/api/bookings/${b3.data.id}/checks/pickup/${ph1.data.photo}`, { headers: { cookie: "" } });
check(phr.status === 401, "photo privée : refusée sans session");
check((await anne(`/api/bookings/${b3.data.id}/checks/pickup/${ph1.data.photo}`)).status === 200, "photo visible par la propriétaire");
check((await bert(`/api/bookings/${b3.data.id}/checks/pickup/${ph1.data.photo}`)).status === 404, "photo invisible pour les autres membres");
check((await anne(`/api/bookings/${b3.data.id}/checks/pickup/${ph2.data.photo}`)).status === 404, "photo retirée avant validation supprimée");
check((await fetch(BASE + `/photos/checks/${b3.data.id}/pickup/${ph1.data.photo}`)).status === 404, "pas d'accès public aux photos d'état des lieux");
check((await anne("/api/notifications")).data.notifications.some((n) => n.kind === "check_pickup_issues"), "Anne prévenue des remarques");
check(/^[0-9A-F]{12}$/.test(av3.checks[0].seal) && av3.checks[0].intact === true && ck.data.seal === av3.checks[0].seal, "état des lieux scellé, sceau intact");
check(av3.checks[0].photo_times.length === 1 && Math.abs(Date.parse(av3.checks[0].photo_times[0]) - Date.now()) < 120e3, "heure de la photo notée par le serveur");
check((await carl(`/api/bookings/${b3.data.id}/checks/pickup/photo`, { method: "POST", raw: png, type: "image/png" })).data.error === "not_allowed", "plus de photo ajoutée après validation");
check((await carl("/api/bookings?role=renter")).data.bookings.find((x) => x.id === b3.data.id).pickup_done === 1, "liste : état des lieux fait");
check(av3.can_check.return === true && (await carl(`/api/bookings/${b3.data.id}`)).data.can_check.return === false, "état des lieux au retour : la propriétaire seulement");
check((await anne(`/api/bookings/${b3.data.id}/handover/return`, { method: "POST", json: {} })).data.error === "not_allowed", "la propriétaire n'affiche pas le code de retour");
const rph = await anne(`/api/bookings/${b3.data.id}/checks/return/photo`, { method: "POST", raw: png, type: "image/png" });
const rcode = await codeOf(carl, b3.data.id, "return");
check((await anne(`/api/bookings/${b3.data.id}/checks/return`, { method: "POST", json: { ok: true, photos: [rph.data.photo], code: rcode } })).data.error === "certify_needed", "retour : case de certification obligatoire");
check((await anne(`/api/bookings/${b3.data.id}/checks/return`, { method: "POST", json: { ok: true, photos: [rph.data.photo], code: rcode, certify: true } })).status === 201, "état des lieux au retour validé, sur place");
const cv3 = (await carl(`/api/bookings/${b3.data.id}`)).data;
check(cv3.booking.status === "completed", "l'état des lieux au retour clôt la location");
check(cv3.checks.length === 2 && cv3.checks[1].kind === "return" && cv3.checks[1].ok === true && cv3.checks[1].certified === true && cv3.checks[1].witnessed === true && cv3.checks[1].intact === true, "Carl voit le retour certifié en parfait état, fait en sa présence");
check((await carl(`/api/bookings/${b3.data.id}/review`, { method: "POST", json: { rating: 5, comment: "Anne est adorable, matériel nickel." } })).status === 201, "avis du locataire");
check((await anne("/api/notifications")).data.notifications.some((n) => n.kind === "review_request" && n.booking_id === b3.data.id), "demande d'avis automatique à la fin de la location");
check((await carl("/api/notifications")).data.notifications.some((n) => n.kind === "review_request" && n.booking_id === b3.data.id), "demande d'avis aussi au locataire");
const aw = (await anne(`/api/bookings/${b3.data.id}`)).data;
check(aw.their_review === null && aw.their_review_waiting === true && aw.booking.can_review === true && aw.booking.review_until > T, "avis du locataire caché tant que la propriétaire n'a pas laissé le sien");
check((await anne("/api/notifications")).data.notifications.some((n) => n.kind === "review_waiting"), "propriétaire invitée à laisser son avis");
check((await anne("/api/me")).data.to_review >= 1, "compteur d'avis à laisser");
check((await bert(`/api/users/${aw.booking.owner_id}`)).data.user.reviews === 0, "avis pas encore public");
check((await anne(`/api/bookings/${b3.data.id}/review`, { method: "POST", json: { rating: 4, comment: "Rendu propre." } })).status === 201, "avis du propriétaire");
const cw = (await carl(`/api/bookings/${b3.data.id}`)).data;
check(cw.their_review && cw.their_review.rating === 4 && cw.booking.can_review === false, "les deux avis publiés ensemble");
const anneP = (await bert(`/api/users/${aw.booking.owner_id}`)).data, carlP = (await bert(`/api/users/${aw.booking.renter_id}`)).data;
check(anneP.user.as_owner.rating === 5 && anneP.user.as_owner.reviews === 1 && anneP.user.as_renter.reviews === 0, "note d'Anne comme loueuse : 5");
check(carlP.user.as_renter.rating === 4 && carlP.user.as_renter.reviews === 1 && carlP.reviews[0].as_role === "renter", "note de Carl comme locataire : 4");
check(cw.other.stats.rating === 5 && aw.other.stats !== undefined, "note de l'autre membre dans la réservation");
check((await carl(`/api/bookings/${b3.data.id}/review`, { method: "POST", json: { rating: 1 } })).data.error === "already_reviewed", "un seul avis");
const det = (await bert(`/api/items/${ids[0]}`)).data;
check(det.reviews.length === 1 && det.owner.rating === 5, "avis visible sur la fiche, note de la propriétaire 5");

// Tableau de bord : suggestion de promo pour demain.
const mine = (await bert("/api/my/items")).data.items;
check(mine.find((i) => i.id === ids[3]).suggest_promo === true, "suggestion de promo pour la perceuse libre demain");
check(mine.find((i) => i.id === ids[5]).suggest_promo === false, "pas de suggestion si promo auto déjà active");

// Photo
const up = await anne(`/api/items/${ids[0]}/photos`, { method: "POST", raw: png, type: "image/png" });
check(up.status === 201 && up.data.photos.length === 1, "photo envoyée");
check((await fetch(BASE + "/photos/" + up.data.photos[0])).status === 200, "photo servie");
for (let i = 1; i < 6; i++) await anne(`/api/items/${ids[0]}/photos`, { method: "POST", raw: png, type: "image/png" });
const ph7 = await anne(`/api/items/${ids[0]}/photos`, { method: "POST", raw: png, type: "image/png" });
check(ph7.status === 400 && ph7.data.error === "too_many_photos", "6 photos maximum par annonce");
check((await anne(`/api/items/${ids[0]}`)).data.max_photos === 6, "limite de photos annoncée à l'écran");
await anne(`/api/items/${ids[0]}/photos`, { method: "PUT", json: { photos: [] } });

// Période de disponibilité choisie par le loueur, et blocage d'une période entière.
const avail = (who, v) => who(`/api/items/${ids[0]}/availability`, { method: "PUT", json: { available_until: v } });
const freeOn = async (d) => (await bert(`/api/items/${ids[0]}/quote?start=${d}&end=${d}`)).data.available;
check((await avail(anne, add(T, -1))).data.error === "bad_until", "période : pas de date passée");
check((await avail(anne, add(T, 800))).data.error === "bad_until", "période : deux ans au plus");
check((await avail(bert, add(T, 10))).status === 403, "période : seulement le propriétaire");
check((await avail(anne, add(T, 10))).data.available_until === add(T, 10), "louable jusqu'à J+10");
check(await freeOn(add(T, 10)) === true && await freeOn(add(T, 11)) === false, "plus réservable après la période");
const cal0 = (await anne(`/api/items/${ids[0]}`)).data;
check(cal0.item.available_until === add(T, 10) && cal0.calendar.find((c) => c.day === add(T, 11)).state === "closed" && cal0.calendar.length === 366, "calendrier du loueur sur un an, jours hors période marqués");
check(!(await bert(`/api/items?start=${add(T, 12)}&end=${add(T, 13)}`)).data.items.some((i) => i.id === ids[0]), "hors période : absent de la recherche par dates");
check((await bert("/api/bookings", { method: "POST", json: { item_id: ids[0], start_day: add(T, 20), end_day: add(T, 21) } })).data.error === "unavailable", "hors période : réservation refusée");
check((await avail(anne, null)).data.available_until === null && await freeOn(add(T, 40)) === true, "sans limite de date");
const span = Array.from({ length: 30 }, (_, i) => add(T, 60 + i));
await anne(`/api/items/${ids[0]}/blocks`, { method: "PUT", json: { add: span } });
check(await freeOn(add(T, 75)) === false && (await anne(`/api/items/${ids[0]}`)).data.calendar.filter((c) => c.state === "blocked").length >= 30, "période de 30 jours bloquée d'un coup");
await anne(`/api/items/${ids[0]}/blocks`, { method: "PUT", json: { remove: span } });
check(await freeOn(add(T, 75)) === true, "période libérée");

// Frais de service (lancer le serveur avec --var FEE_PERCENT:7), remises longue durée.
const fee = (await bert(`/api/items/${ids[2]}`)).data.fee_percent;
await anne(`/api/items/${ids[2]}`, { method: "PUT", json: { ...demo[2][1], discount_3d: 10, discount_7d: 25 } });
const q7 = (await carl(`/api/items/${ids[2]}/quote?start=${add(T, 30)}&end=${add(T, 36)}`)).data.quote;
check(q7.long_percent === 25 && q7.total === Math.round(2500 * 7 * 0.75), "remise -25 % dès 7 jours");
check(q7.fee === Math.round(q7.total * fee / 100) && q7.to_pay === q7.total + q7.fee, `frais de service ${fee} % ajoutés au total`);
{
  const { quote: qf } = await import("../src/util.js");
  const small = qf({ price_day: 500, deposit: 0 }, add(T, 40), add(T, 40), [], 7);
  check(small.fee === 50 && small.fee_min === true && small.to_pay === 550, "petite location : frais minimum 0,50 € au lieu de 0,35 €");
  const stripeCost = (c) => 25 + 0.015 * c;
  check([100, 300, 500, 800, 1000, 2500, 10000].every((c) => { const q = qf({ price_day: c, deposit: 0 }, add(T, 40), add(T, 40), [], 7); return q.fee >= 1.5 * stripeCost(q.to_pay) - 0.5; }), "frais de service ≥ 150 % des frais Stripe, quel que soit le montant");
  check(qf({ price_day: 0, deposit: 0 }, add(T, 40), add(T, 40), [], 7).fee === 0 && qf({ price_day: 500, deposit: 0 }, add(T, 40), add(T, 40), [], 0).fee === 0, "pas de frais pour un prêt gratuit ni en main propre");
}

// Favoris
check((await carl(`/api/favorites/${ids[0]}`, { method: "PUT", json: {} })).status === 200, "favori ajouté");
check((await carl("/api/me")).data.favorites.includes(ids[0]), "favori listé dans /api/me");
check((await carl("/api/favorites")).data.items[0].id === ids[0], "page favoris");
await carl(`/api/favorites/${ids[0]}`, { method: "DELETE" });
check((await carl("/api/favorites")).data.items.length === 0, "favori retiré");

// Panier : deux demandes d'un coup, une impossible.
const cart = await carl("/api/bookings/batch", { method: "POST", json: { lines: [
  { item_id: ids[3], start_day: add(T, 10), end_day: add(T, 11), message: "Pour le week-end" },
  { item_id: ids[4], start_day: add(T, 10), end_day: add(T, 10) },
  { item_id: ids[2], start_day: add(T, 8), end_day: add(T, 9) },
] } });
check(cart.data.results.filter((r) => r.id).length === 2 && cart.data.results[2].error === "unavailable", "panier : 2 demandes envoyées, 1 refusée");

// Paiement en ligne (serveur lancé avec le faux Stripe : voir scripts/stripe-mock.mjs).
const MOCK = process.env.STRIPE_MOCK || "http://127.0.0.1:12111";
const WHSEC = process.env.STRIPE_WEBHOOK_SECRET || "whsec_local";
const { createHmac } = await import("node:crypto");
const hook = async (type, object) => {
  const body = JSON.stringify({ id: "evt_" + Math.random().toString(36).slice(2), type, data: { object } });
  const ts = Math.floor(Date.now() / 1000);
  const sig = createHmac("sha256", WHSEC).update(`${ts}.${body}`).digest("hex");
  return fetch(BASE + "/api/stripe/webhook", { method: "POST", headers: { "content-type": "application/json", "stripe-signature": `t=${ts},v1=${sig}` }, body });
};
const mock = async (path, method = "GET") => (await fetch(MOCK + path, { method, headers: { authorization: "Bearer sk_test_local" } })).json();
const po0 = (await anne("/api/me/payouts")).data;
if (!po0.enabled) console.log("(paiement en ligne non configuré : tests Stripe sautés)");
else {
  const dina = client(), eric = client();
  await dina("/api/auth/signup", { method: "POST", json: { birth_date: "1990-05-12", adult: true, email: `dina.${stamp}@exemple.be`, password: "motdepasse1", name: "Dina Lambert", city: "Liège", postal_code: "4000" } });
  await dina("/api/me", { method: "PUT", json: { name: "Dina Lambert", city: "Liège", postal_code: "4000", phone: "0499 11 22 33", lang: "fr" } });
  await eric("/api/auth/signup", { method: "POST", json: { birth_date: "1990-05-12", adult: true, email: `eric.${stamp}@exemple.be`, password: "motdepasse1", name: "Éric Martin", city: "Liège", postal_code: "4020" } });
  const it = (await dina("/api/items", { method: "POST", json: { title: "Scie sauteuse Bosch", category: "diy", price_day: 10, deposit: 30, city: "Liège", postal_code: "4000", instant_book: true, last_minute: true } })).data.id;
  const it2 = (await dina("/api/items", { method: "POST", json: { title: "Ponceuse orbitale", category: "diy", price_day: 9, city: "Liège", postal_code: "4000" } })).data.id;
  check((await eric(`/api/items/${it}`)).data.pay_online === false, "sans compte de virement : paiement en main propre, sans frais");
  check((await dina("/api/me/payouts")).data.account === false, "virements pas encore activés");
  // Inscription comme sur Vinted : un formulaire dans Yuniid (identité + IBAN), sans compte Stripe à créer.
  const PO = { first_name: "Dina", last_name: "Lambert", dob: "1990-04-12", line1: "Rue Saint-Gilles 12", postal_code: "4000", city: "Liège", phone: "0499 11 22 33", iban: "BE68 5390 0754 7034", accept: true };
  const bad = async (patch) => (await dina("/api/me/payouts", { method: "POST", json: { ...PO, ...patch } })).data.error;
  check(await bad({ iban: "BE68 5390 0754 7035" }) === "bad_iban", "IBAN à la mauvaise clé refusé");
  check(await bad({ dob: "2015-01-01" }) === "too_young", "moins de 18 ans refusé");
  check(await bad({ postal_code: "40" }) === "bad_address", "adresse incomplète refusée");
  check(await bad({ phone: "12" }) === "bad_phone", "téléphone invalide refusé");
  check(await bad({ accept: false }) === "accept_required", "conditions à accepter");
  check(!(await mock("/_calls")).some((c) => c.path === "/v1/accounts" && c.method === "POST" && c.params.email === `dina.${stamp}@exemple.be`), "rien envoyé à Stripe tant que le formulaire n'est pas bon");
  const on = await dina("/api/me/payouts", { method: "POST", json: PO });
  check(on.status === 200 && on.data.ready === true && on.data.bank.last4 === "7034" && !on.data.url, "cagnotte active tout de suite, sans quitter Yuniid");
  const acct = (await mock("/_calls")).filter((c) => c.path === "/v1/accounts" && c.method === "POST").pop();
  check(acct.params.country === "BE" && acct.params["capabilities[transfers][requested]"] === "true" && acct.idem.startsWith("account-"), "compte belge créé");
  check(acct.params["controller[stripe_dashboard][type]"] === "none" && acct.params["controller[requirement_collection]"] === "application", "aucun tableau de bord Stripe : tout se passe dans Yuniid");
  check(acct.params["individual[dob][year]"] === "1990" && acct.params["individual[address][postal_code]"] === "4000" && acct.params["individual[phone]"] === "+32499112233", "identité transmise");
  check(acct.params["external_account[account_number]"] === "BE68539007547034" && acct.params["tos_acceptance[date]"], "IBAN et acceptation des conditions transmis");
  check((await dina("/api/me/payouts", { method: "POST", json: PO })).status === 200 && (await mock("/_calls")).filter((c) => c.path === "/v1/accounts" && c.method === "POST" && c.params.email === acct.params.email).length === 1, "pas de second compte");
  const ch = await dina("/api/me/payouts/iban", { method: "PUT", json: { iban: "BE71 0961 2345 6769" } });
  check(ch.status === 200 && ch.data.bank.last4 === "6769" && ch.data.ready, "IBAN modifié");
  check((await dina("/api/me/payouts/iban", { method: "PUT", json: { iban: "BE00 1234" } })).data.error === "bad_iban", "nouvel IBAN invalide refusé");
  check((await hook("account.updated", { id: acct.res.id, payouts_enabled: true, capabilities: { transfers: "active" } }).then((r) => r.status)) === 200, "webhook account.updated accepté");
  check((await dina("/api/me/payouts")).data.ready === true, "virements actifs");
  // Pièce d'identité, seulement si la vérification la demande.
  const gil = client();
  await gil("/api/auth/signup", { method: "POST", json: { birth_date: "1990-05-12", adult: true, email: `gil.${stamp}@exemple.be`, password: "motdepasse1", name: "Gil Docquier", city: "Namur", postal_code: "5000" } });
  const g1 = (await gil("/api/me/payouts", { method: "POST", json: { ...PO, first_name: "Gil", last_name: "Docquier", city: "Namur", postal_code: "5000" } })).data;
  check(!g1.ready && g1.needs.includes("document"), "pièce d'identité demandée si nécessaire");
  check((await gil("/api/me/payouts/document?side=front", { method: "POST", raw: Buffer.from("pas une image"), type: "text/plain" })).status === 415, "document : photo uniquement");
  const g2 = await gil("/api/me/payouts/document?side=front", { method: "POST", raw: png, type: "image/png" });
  const fc = (await mock("/_calls")).filter((c) => c.path === "/v1/files").pop();
  check(g2.status === 200 && g2.data.ready === true && fc && fc.account && fc.params.size > png.length, "pièce envoyée à Stripe, cagnotte active");
  check((await fetch(BASE + "/api/stripe/webhook", { method: "POST", headers: { "stripe-signature": "t=1,v1=00" }, body: "{}" })).status === 400, "webhook mal signé refusé");

  const d1 = (await eric(`/api/items/${it}`)).data;
  check(d1.pay_online === true && d1.fee_percent === 7, "paiement en ligne proposé, frais 7 %");
  const k1 = await eric("/api/bookings", { method: "POST", json: { item_id: it, start_day: T, end_day: T } });
  check(k1.data.status === "accepted" && k1.data.payment_status === "due" && k1.data.to_pay === 1070, "réservation immédiate : 10,70 € à payer");
  const v1 = (await eric(`/api/bookings/${k1.data.id}`)).data;
  check(v1.other.phone === null && v1.booking.payment_due_at, "coordonnées masquées tant que ce n'est pas payé, échéance fixée");
  check((await dina(`/api/bookings/${k1.data.id}/handover/pickup`, { method: "POST", json: {} })).data.error === "not_allowed", "pas de remise sans paiement");
  check((await dina(`/api/bookings/${k1.data.id}/pay`, { method: "POST", json: {} })).status === 404, "seul le locataire paie");
  const p1 = await eric(`/api/bookings/${k1.data.id}/pay`, { method: "POST", json: {} });
  check(p1.status === 200 && p1.data.url.startsWith("https://checkout.stripe.test/"), "page de paiement Stripe");
  const cs = (await mock("/_calls")).filter((c) => c.path === "/v1/checkout/sessions" && c.method === "POST").pop();
  check(cs.params["payment_method_types[0]"] === "bancontact" && cs.params["payment_method_types[1]"] === "card" && cs.params["line_items[0][price_data][unit_amount]"] === "1070" && cs.params["line_items[0][price_data][currency]"] === "eur", "Bancontact + carte, 10,70 € en euros");
  check((await eric(`/api/bookings/${k1.data.id}/pay`, { method: "POST", json: {} })).data.url === p1.data.url, "page de paiement ouverte réutilisée");
  check((await hook("checkout.session.completed", { ...cs.res, payment_status: "paid", status: "complete" })).status === 200, "webhook paiement reçu");
  const v2 = (await eric(`/api/bookings/${k1.data.id}`)).data;
  check(v2.booking.payment_status === "paid" && v2.other.phone === "0499 11 22 33", "payé : coordonnées visibles");
  check((await dina("/api/notifications")).data.notifications.some((x) => x.kind === "paid"), "Dina prévenue du paiement");
  check((await eric(`/api/bookings/${k1.data.id}/pay`, { method: "POST", json: {} })).status === 400, "pas de double paiement");
  await pickupCheck(eric, dina, k1.data.id);
  check((await eric(`/api/bookings/${k1.data.id}/action`, { method: "POST", json: { action: "cancel" } })).data.error === "picked_up", "plus d'annulation après la remise de l'objet");
  check((await returnCheck(dina, eric, k1.data.id)).status === 201 && (await eric(`/api/bookings/${k1.data.id}`)).data.booking.status === "completed", "location rendue (état des lieux au retour)");
  await new Promise((r) => setTimeout(r, 400));
  const tr = (await mock("/_calls")).filter((c) => c.path === "/v1/transfers" && c.params["metadata[booking_id]"] === k1.data.id);
  check(tr.length === 1 && tr[0].params.amount === "1000" && tr[0].params.destination === acct.res.id && tr[0].params.source_transaction.startsWith("ch_"), "10 € virés à Dina, Yuniid garde 0,70 €");
  check((await dina(`/api/bookings/${k1.data.id}`)).data.booking.payment_status === "transferred", "statut : viré");

  // Demande acceptée, payée, puis annulée : remboursement complet.
  const k2 = await eric("/api/bookings", { method: "POST", json: { item_id: it2, start_day: add(T, 5), end_day: add(T, 6) } });
  check(k2.data.status === "pending" && k2.data.payment_status === "none", "demande : rien à payer avant acceptation");
  await dina(`/api/bookings/${k2.data.id}/action`, { method: "POST", json: { action: "accept" } });
  check((await eric(`/api/bookings/${k2.data.id}`)).data.booking.payment_status === "due", "acceptée : paiement demandé");
  await eric(`/api/bookings/${k2.data.id}/pay`, { method: "POST", json: {} });
  const cs2 = (await mock("/_calls")).filter((c) => c.path === "/v1/checkout/sessions" && c.method === "POST").pop();
  check(cs2.params["line_items[0][price_data][unit_amount]"] === String(1800 + Math.round(1800 * 0.07)), "montant : 18 € + 7 %");
  const evt = { ...cs2.res, payment_status: "paid", status: "complete" };
  await hook("checkout.session.completed", evt); await hook("checkout.session.completed", evt);
  check((await eric(`/api/bookings/${k2.data.id}/action`, { method: "POST", json: { action: "cancel" } })).status === 200, "annulation");
  const rf = (await mock("/_calls")).filter((c) => c.path === "/v1/refunds" && c.params["metadata[booking_id]"] === k2.data.id);
  check(rf.length === 1 && rf[0].params.payment_intent === cs2.res.payment_intent, "remboursement complet envoyé à Stripe");
  check((await eric(`/api/bookings/${k2.data.id}`)).data.booking.payment_status === "refunded", "statut : remboursé");
  check((await fetch(BASE + `/stripe/retour?vers=reservation&id=${k2.data.id}&paye=1`, { redirect: "manual" })).headers.get("location").endsWith(`/#/reservation/${k2.data.id}?paye=1`), "retour de Stripe vers la réservation");

  // Caution bloquée par carte (option du propriétaire).
  const it3 = (await dina("/api/items", { method: "POST", json: { title: "Perforateur Hilti", category: "diy", price_day: 15, deposit: 50, city: "Liège", postal_code: "4000", instant_book: true, last_minute: true, deposit_hold: true } })).data.id;
  const d3 = (await eric(`/api/items/${it3}`)).data;
  check(d3.deposit_card === true && d3.item.deposit_hold === true, "caution bloquée par carte annoncée sur la fiche");
  const c1 = await eric("/api/bookings", { method: "POST", json: { item_id: it3, start_day: T, end_day: T } });
  check(c1.data.payment_status === "due" && c1.data.deposit_status === "card_needed", "réservation : paiement + carte pour la caution demandés");
  await eric(`/api/bookings/${c1.data.id}/pay`, { method: "POST", json: {} });
  const ccs = (await mock("/_calls")).filter((c) => c.path === "/v1/checkout/sessions" && c.params["metadata[booking_id]"] === c1.data.id).pop();
  await hook("checkout.session.completed", { ...ccs.res, payment_status: "paid", status: "complete" });
  check((await eric(`/api/bookings/${c1.data.id}`)).data.other.phone === null, "payé mais sans carte : coordonnées encore masquées");
  check((await dina(`/api/bookings/${c1.data.id}/handover/pickup`, { method: "POST", json: {} })).data.error === "not_allowed", "pas de remise sans carte pour la caution");
  const sc = await eric(`/api/bookings/${c1.data.id}/deposit-card`, { method: "POST", json: {} });
  check(sc.status === 200 && sc.data.url.startsWith("https://checkout.stripe.test/setup/"), "page Stripe d'enregistrement de carte");
  const scs = (await mock("/_calls")).filter((c) => c.path === "/v1/checkout/sessions" && c.params.mode === "setup" && c.params["metadata[booking_id]"] === c1.data.id).pop();
  check(scs.params["payment_method_types[0]"] === "card" && !scs.params["payment_method_types[1]"] && scs.params.customer.startsWith("cus_"), "carte uniquement, client Stripe créé");
  await hook("checkout.session.completed", { ...scs.res, status: "complete" });
  const h1 = (await mock("/_calls")).filter((c) => c.path === "/v1/payment_intents" && c.method === "POST" && c.params["metadata[booking_id]"] === c1.data.id);
  check(h1.length === 1 && h1[0].params.amount === "5000" && h1[0].params.capture_method === "manual" && h1[0].params.off_session === "true", "50 € bloqués sur la carte (location aujourd'hui)");
  const v3 = (await eric(`/api/bookings/${c1.data.id}`)).data;
  check(v3.booking.deposit_status === "held" && v3.other.phone === "0499 11 22 33" && v3.booking.deposit_pm === undefined, "caution bloquée, coordonnées visibles, identifiants Stripe non exposés");
  check((await dina(`/api/bookings/${c1.data.id}/deposit`, { method: "POST", json: { action: "release" } })).data.error === "deposit_not_held", "pas de décision avant le retour");
  await pickupCheck(eric, dina, c1.data.id);
  check((await dina(`/api/bookings/${c1.data.id}/deposit`, { method: "POST", json: { action: "claim", amount: 10, reason: "Mèche cassée dans le mandrin" } })).data.error === "deposit_not_held", "pas de retenue avant le retour");
  check((await eric(`/api/bookings/${c1.data.id}/checks/return/photo`, { method: "POST", raw: png, type: "image/png" })).data.error === "not_allowed", "état des lieux au retour : seulement le propriétaire");
  check((await returnCheck(dina, eric, c1.data.id, false, "Mèche cassée dans le mandrin")).status === 201, "retour : dégât constaté sur place");
  check((await dina(`/api/bookings/${c1.data.id}`)).data.booking.deposit_release_at > new Date().toISOString(), "retour : 48 h pour décider");
  check((await eric(`/api/bookings/${c1.data.id}/deposit`, { method: "POST", json: { action: "release" } })).status === 404, "seul le propriétaire décide");
  check((await dina(`/api/bookings/${c1.data.id}/deposit`, { method: "POST", json: { action: "claim", amount: 60, reason: "Mèche cassée dans le mandrin" } })).data.error === "claim_too_high", "pas plus que la caution");
  check((await dina(`/api/bookings/${c1.data.id}/deposit`, { method: "POST", json: { action: "claim", amount: 10, reason: "abîmé" } })).data.error === "reason_required", "raison obligatoire");
  const cl = await dina(`/api/bookings/${c1.data.id}/deposit`, { method: "POST", json: { action: "claim", amount: 12.5, reason: "Mèche cassée dans le mandrin, remplacement 12,50 €" } });
  check(cl.data.deposit_status === "claimed" && cl.data.claimed === 1250, "12,50 € retenus sur la caution");
  const cap = (await mock("/_calls")).filter((c) => c.path === `/v1/payment_intents/${h1[0].res.id}/capture`);
  const dtr = (await mock("/_calls")).filter((c) => c.path === "/v1/transfers" && c.params["metadata[booking_id]"] === c1.data.id && c.params["metadata[kind]"] === "deposit");
  check(cap.length === 1 && cap[0].params.amount_to_capture === "1250" && dtr.length === 1 && dtr[0].params.amount === "1250", "capture partielle et virement du montant retenu à Dina");
  check((await eric("/api/notifications")).data.notifications.some((x) => x.kind === "deposit_claimed"), "Éric prévenu, raison visible");
  check((await dina(`/api/bookings/${c1.data.id}/deposit`, { method: "POST", json: { action: "release" } })).data.error === "deposit_not_held", "décision unique");


  // Carte refusée, puis annulation.
  const fanny = client();
  await fanny("/api/auth/signup", { method: "POST", json: { birth_date: "1990-05-12", adult: true, email: `fanny.refus.${stamp}@exemple.be`, password: "motdepasse1", name: "Fanny Colin", city: "Liège", postal_code: "4000" } });
  const c2 = await fanny("/api/bookings", { method: "POST", json: { item_id: it3, start_day: TM, end_day: TM } });
  await fanny(`/api/bookings/${c2.data.id}/pay`, { method: "POST", json: {} });
  const fcs = (await mock("/_calls")).filter((c) => c.path === "/v1/checkout/sessions" && c.params["metadata[booking_id]"] === c2.data.id).pop();
  await hook("checkout.session.completed", { ...fcs.res, payment_status: "paid", status: "complete" });
  await fanny(`/api/bookings/${c2.data.id}/deposit-card`, { method: "POST", json: {} });
  const fsc = (await mock("/_calls")).filter((c) => c.path === "/v1/checkout/sessions" && c.params.mode === "setup" && c.params["metadata[booking_id]"] === c2.data.id).pop();
  await hook("checkout.session.completed", { ...fsc.res, status: "complete" });
  check((await fanny(`/api/bookings/${c2.data.id}`)).data.booking.deposit_status === "failed", "carte refusée : caution non bloquée");
  check((await dina("/api/notifications")).data.notifications.some((x) => x.kind === "deposit_failed_owner"), "Dina prévenue : demander la caution en main propre");
  check((await fanny(`/api/bookings/${c2.data.id}/deposit-card`, { method: "POST", json: {} })).status === 200, "possibilité d'enregistrer une autre carte");
  await fanny(`/api/bookings/${c2.data.id}/action`, { method: "POST", json: { action: "cancel" } });
  const fv = (await fanny(`/api/bookings/${c2.data.id}`)).data.booking;
  check(fv.payment_status === "refunded" && fv.deposit_status === "none", "annulation : remboursée, plus de caution");

  // Caution bloquée puis réservation annulée : libérée.
  const c3 = await eric("/api/bookings", { method: "POST", json: { item_id: it3, start_day: TM, end_day: TM } });
  await eric(`/api/bookings/${c3.data.id}/pay`, { method: "POST", json: {} });
  const ecs = (await mock("/_calls")).filter((c) => c.path === "/v1/checkout/sessions" && c.params["metadata[booking_id]"] === c3.data.id).pop();
  await hook("checkout.session.completed", { ...ecs.res, payment_status: "paid", status: "complete" });
  await eric(`/api/bookings/${c3.data.id}/deposit-card`, { method: "POST", json: {} });
  const esc2 = (await mock("/_calls")).filter((c) => c.path === "/v1/checkout/sessions" && c.params.mode === "setup" && c.params["metadata[booking_id]"] === c3.data.id).pop();
  await hook("checkout.session.completed", { ...esc2.res, status: "complete" });
  check((await eric(`/api/bookings/${c3.data.id}`)).data.booking.deposit_status === "held", "caution bloquée la veille");
  const h3 = (await mock("/_calls")).filter((c) => c.path === "/v1/payment_intents" && c.method === "POST" && c.params["metadata[booking_id]"] === c3.data.id).pop();
  await dina(`/api/bookings/${c3.data.id}/action`, { method: "POST", json: { action: "cancel" } });
  check((await mock("/_calls")).some((c) => c.path === `/v1/payment_intents/${h3.res.id}/cancel`) && (await eric(`/api/bookings/${c3.data.id}`)).data.booking.deposit_status === "released", "annulée : caution libérée sur la carte");

  // Cagnotte : les gains restent sur le compte Stripe ; virement en un clic ou paiement d'une location.
  check(acct.params["settings[payouts][schedule][interval]"] === "manual", "compte créé sans virement automatique (cagnotte)");
  const w0 = (await dina("/api/me/wallet")).data;
  check(w0.ready && w0.available === 0 && w0.pending >= 1000, "cagnotte : 10 € en route");
  check((await dina("/api/me/wallet/payout", { method: "POST", json: {} })).data.error === "wallet_empty", "rien à virer tant que ce n'est pas disponible");
  check((await eric("/api/me/wallet")).data.ready === false, "pas de cagnotte sans paiements en ligne");
  await mock(`/_settle/${acct.res.id}`, "POST");
  const w1 = (await dina("/api/me/wallet")).data;
  const A = w0.pending;
  check(w1.available === A && A >= 1000 && w1.moves.some((m) => m.kind === "earned" && m.amount === 1000 && m.booking === k1.data.id), "cagnotte : gains disponibles, location dans l'historique");
  // Éric active aussi les paiements et loue un objet ; Dina le paie avec sa cagnotte.
  await eric("/api/me/payouts", { method: "POST", json: { ...PO, first_name: "Éric", last_name: "Martin", postal_code: "4020", iban: "BE71 0961 2345 6769" } });
  const eacct = (await mock("/_calls")).filter((c) => c.path === "/v1/accounts" && c.method === "POST").pop().res.id;
  await hook("account.updated", { id: eacct, payouts_enabled: true, capabilities: { transfers: "active" } });
  const ei = (await eric("/api/items", { method: "POST", json: { title: "Brouette", category: "garden", price_day: 5, city: "Liège", postal_code: "4020", instant_book: true, last_minute: true } })).data.id;
  const ei2 = (await eric("/api/items", { method: "POST", json: { title: "Bétonnière", category: "diy", price_day: 40, city: "Liège", postal_code: "4020", instant_book: true, last_minute: true } })).data.id;
  const wb = await dina("/api/bookings", { method: "POST", json: { item_id: ei, start_day: add(T, 3), end_day: add(T, 3) } });
  check(wb.data.to_pay === 550, "location à 5,50 €");
  check((await eric(`/api/bookings/${wb.data.id}/pay-wallet`, { method: "POST", json: {} })).status === 404, "seule la personne qui loue paie avec sa cagnotte");
  const wb2 = await dina("/api/bookings", { method: "POST", json: { item_id: ei2, start_day: add(T, 3), end_day: add(T, 3) } });
  check((await dina(`/api/bookings/${wb2.data.id}/pay-wallet`, { method: "POST", json: {} })).data.error === "wallet_short", "cagnotte insuffisante refusée (42,80 €)");
  const pw1 = await dina(`/api/bookings/${wb.data.id}/pay-wallet`, { method: "POST", json: {} });
  check(pw1.status === 200 && pw1.data.amount === 550, "payé avec la cagnotte");
  const dch = (await mock("/_calls")).filter((c) => c.path === "/v1/charges" && c.params["metadata[booking_id]"] === wb.data.id);
  check(dch.length === 1 && dch[0].params.source === acct.res.id && dch[0].params.amount === "550", "5,50 € prélevés sur le compte Stripe de Dina");
  const wv = (await dina(`/api/bookings/${wb.data.id}`)).data;
  check(wv.booking.payment_status === "paid" && wv.booking.paid_with === "wallet", "réservation payée (cagnotte)");
  check((await eric("/api/notifications")).data.notifications.some((x) => x.kind === "paid"), "Éric prévenu du paiement");
  check((await dina("/api/me/wallet")).data.available === A - 550, "cagnotte : 5,50 € en moins");
  check((await dina(`/api/bookings/${wb.data.id}/pay-wallet`, { method: "POST", json: {} })).status === 400, "pas de double paiement par la cagnotte");
  // Annulée : l'argent retourne dans la cagnotte.
  await dina(`/api/bookings/${wb.data.id}/action`, { method: "POST", json: { action: "cancel" } });
  const rtr = (await mock("/_calls")).filter((c) => c.path === "/v1/transfers" && c.params["metadata[booking_id]"] === wb.data.id);
  check(rtr.length === 1 && rtr[0].params.destination === acct.res.id && rtr[0].params.amount === "550" && rtr[0].params["metadata[kind]"] === "refund", "annulée : 5,50 € reversés dans la cagnotte");
  const w2 = (await dina("/api/me/wallet")).data;
  check(w2.available === A && w2.moves.some((m) => m.kind === "refund") && w2.moves.some((m) => m.kind === "spent"), "cagnotte : montant revenu, historique complet");
  // Nouvelle location payée avec la cagnotte, rendue : Éric reçoit ses 5 € depuis ce prélèvement.
  const wb3 = await dina("/api/bookings", { method: "POST", json: { item_id: ei, start_day: T, end_day: T } });
  await dina(`/api/bookings/${wb3.data.id}/pay-wallet`, { method: "POST", json: {} });
  await pickupCheck(dina, eric, wb3.data.id);
  await returnCheck(eric, dina, wb3.data.id);
  await new Promise((r) => setTimeout(r, 400));
  const etr = (await mock("/_calls")).filter((c) => c.path === "/v1/transfers" && c.params["metadata[booking_id]"] === wb3.data.id && !c.params["metadata[kind]"]);
  check(etr.length === 1 && etr[0].params.destination === eacct && etr[0].params.amount === "500" && etr[0].params.source_transaction.startsWith("py_"), "5 € virés dans la cagnotte d'Éric");
  // Virement de la cagnotte vers la banque, en un clic.
  const out = await dina("/api/me/wallet/payout", { method: "POST", json: {} });
  check(out.status === 200 && out.data.amount === A - 550, "cagnotte virée en entier");
  const pc = (await mock("/_calls")).filter((c) => c.path === "/v1/payouts").pop();
  check(pc.account === acct.res.id && pc.params.amount === String(A - 550) && pc.params.currency === "eur", "virement Stripe depuis le compte de Dina");
  const w3 = (await dina("/api/me/wallet")).data;
  check(w3.available === 0 && w3.moves[0].kind === "payout" && w3.moves[0].amount === -(A - 550), "cagnotte vide, virement dans l'historique");
  check((await dina("/api/me/wallet/payout", { method: "POST", json: {} })).data.error === "wallet_empty", "pas de second virement à vide");
  // Rendu en parfait état, certifié sur place : caution libérée aussitôt, plus de retenue possible.
  const c9 = await eric("/api/bookings", { method: "POST", json: { item_id: it3, start_day: T, end_day: T } });
  await eric(`/api/bookings/${c9.data.id}/pay`, { method: "POST", json: {} });
  await hook("checkout.session.completed", { ...(await mock("/_calls")).filter((c) => c.path === "/v1/checkout/sessions" && c.params["metadata[booking_id]"] === c9.data.id).pop().res, payment_status: "paid", status: "complete" });
  await eric(`/api/bookings/${c9.data.id}/deposit-card`, { method: "POST", json: {} });
  await hook("checkout.session.completed", { ...(await mock("/_calls")).filter((c) => c.path === "/v1/checkout/sessions" && c.params.mode === "setup" && c.params["metadata[booking_id]"] === c9.data.id).pop().res, status: "complete" });
  check((await eric(`/api/bookings/${c9.data.id}`)).data.booking.deposit_status === "held", "2e location : caution bloquée");
  await pickupCheck(eric, dina, c9.data.id);
  await returnCheck(dina, eric, c9.data.id, true);
  const v9 = (await eric(`/api/bookings/${c9.data.id}`)).data;
  const h9 = (await mock("/_calls")).find((c) => c.path === "/v1/payment_intents" && c.method === "POST" && c.params["metadata[booking_id]"] === c9.data.id);
  check(v9.booking.status === "completed" && v9.booking.deposit_status === "released" && (await mock("/_calls")).some((c) => c.path === `/v1/payment_intents/${h9.res.id}/cancel`), "retour certifié parfait : caution libérée aussitôt");
  check((await dina(`/api/bookings/${c9.data.id}/deposit`, { method: "POST", json: { action: "claim", amount: 5, reason: "Je change d'avis après coup" } })).data.error === "deposit_not_held", "plus de retenue après un retour certifié parfait");
}

// Notifications et boîte de réception
const bertMe = (await bert("/api/me")).data;
check(bertMe.notifications >= 2, "Bert a des notifications (demandes reçues)");
const nl = (await bert("/api/notifications")).data.notifications;
check(nl.some((n) => n.kind === "request" && n.actor === "Carl"), "notification « nouvelle demande » de Carl");
await bert("/api/notifications/read", { method: "POST", json: {} });
check((await bert("/api/me")).data.notifications === 0, "notifications marquées lues");
check((await bert("/api/inbox")).data.threads.some((t) => t.last_body === "Pour le week-end"), "boîte de réception");

// Mot de passe
check((await carl("/api/me/password", { method: "PUT", json: { current: "mauvais", password: "nouveau123" } })).status === 401, "changement refusé sans bon mot de passe");
check((await carl("/api/me/password", { method: "PUT", json: { current: "password12", password: "nouveau123" } })).status === 200, "mot de passe changé");
check((await carl("/api/auth/forgot", { method: "POST", json: { email: "inconnu@exemple.be" } })).status === 200, "mot de passe oublié : réponse neutre");
check((await carl("/api/auth/reset", { method: "POST", json: { token: "faux", password: "abcdefgh1" } })).data.error === "bad_token", "jeton invalide refusé");

// Photo de profil
const av = await anne("/api/me/avatar", { method: "POST", raw: png, type: "image/png" });
check(av.status === 200 && (await fetch(BASE + "/photos/" + av.data.avatar)).status === 200, "photo de profil");
check((await fetch(BASE + "/api/items", { method: "POST", headers: { "content-type": "application/json", origin: "https://evil.example" }, body: "{}" })).status === 403, "origine étrangère refusée");
check((await anne("/api/auth/logout", { method: "POST", json: {} })).status === 200 && (await anne("/api/me")).data.user === null, "déconnexion");
console.log(`\n${ok} vérifications réussies.`);
