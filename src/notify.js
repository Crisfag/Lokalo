// Notifications dans l'application et, si une clé Resend est configurée, par e-mail.
import { uid, nowIso } from "./util.js";

const T = {
  fr: {
    check_pickup: ["État des lieux au retrait : « {item} »", "{actor} a pris « {item} » en photo au retrait et confirme qu'il est en parfait état de fonctionnement."],
    check_pickup_issues: ["État des lieux au retrait : « {item} »", "{actor} a pris « {item} » en photo au retrait et a noté des remarques sur son état. Jette un œil dans la réservation."],
    check_return: ["État des lieux au retour : « {item} »", "{actor} a pris « {item} » en photo au retour : tout est en ordre."],
    check_return_issues: ["État des lieux au retour : « {item} »", "{actor} a pris « {item} » en photo au retour et a noté des remarques. Jette un œil dans la réservation."],
    deposit_failed: ["Caution non bloquée : « {item} »", "Ta carte a refusé le blocage de la caution pour « {item} ». Enregistre une autre carte depuis la réservation."],
    deposit_failed_owner: ["Caution non bloquée : « {item} »", "La caution de « {item} » n'a pas pu être bloquée sur la carte de la personne qui loue. Elle peut enregistrer une autre carte ; sinon, demande la caution en main propre."],
    deposit_released: ["Caution libérée : « {item} »", "La caution de « {item} » est libérée : le montant n'est plus bloqué sur ta carte."],
    deposit_claimed: ["Caution retenue en partie : « {item} »", "{actor} a retenu une partie de la caution pour « {item} ». Le montant et la raison sont dans la réservation."],
    request: ["Nouvelle demande pour « {item} »", "{actor} aimerait louer « {item} ». Réponds vite : les demandes non traitées expirent."],
    accepted: ["Réservation acceptée : « {item} »", "{actor} a accepté ta demande. Si un paiement en ligne est demandé, règle-le vite pour garder tes dates."],
    declined: ["Demande refusée : « {item} »", "{actor} ne peut pas te prêter « {item} » à ces dates. D'autres voisins l'ont peut-être !"],
    cancelled: ["Réservation annulée : « {item} »", "{actor} a annulé la réservation de « {item} »."],
    message: ["Nouveau message de {actor}", "{actor} t'a écrit à propos de « {item} »."],
    review: ["Nouvel avis de {actor}", "{actor} a laissé un avis après la location de « {item} ». Il est visible sur ton profil."],
    review_request: ["Comment s'est passée la location ? « {item} »", "La location de « {item} » est terminée. Laisse un avis sur {actor} : tu as 48 heures. Vos deux avis seront publiés ensemble."],
    review_reminder: ["Dernier jour pour ton avis : « {item} »", "C'est le dernier jour pour laisser ton avis sur {actor} après la location de « {item} ». Ça prend 30 secondes et ça aide toute la communauté."],
    review_waiting: ["{actor} a laissé son avis", "{actor} a laissé son avis après la location de « {item} ». Laisse le tien pour découvrir les deux : ils sont publiés ensemble."],
    paid: ["Paiement reçu : « {item} »", "{actor} a payé la location de « {item} ». L'argent arrive dans ta cagnotte le lendemain de la fin de la location."],
    reset: ["Réinitialiser ton mot de passe Yuniid", "Pour choisir un nouveau mot de passe, ouvre ce lien (valable 1 heure) :"],
    open: "Ouvrir sur Yuniid", footer: "Tu reçois cet e-mail car tu as un compte Yuniid. Tu peux couper ces e-mails dans ton profil.",
  },
  nl: {
    check_pickup: ["Staat bij ophalen: « {item} »", "{actor} heeft « {item} » bij het ophalen gefotografeerd en bevestigt dat het perfect werkt."],
    check_pickup_issues: ["Staat bij ophalen: « {item} »", "{actor} heeft « {item} » bij het ophalen gefotografeerd en opmerkingen genoteerd over de staat. Bekijk de reservatie."],
    check_return: ["Staat bij terugbrengen: « {item} »", "{actor} heeft « {item} » bij het terugbrengen gefotografeerd: alles is in orde."],
    check_return_issues: ["Staat bij terugbrengen: « {item} »", "{actor} heeft « {item} » bij het terugbrengen gefotografeerd en opmerkingen genoteerd. Bekijk de reservatie."],
    deposit_failed: ["Waarborg niet geblokkeerd: « {item} »", "Je kaart weigerde de blokkering van de waarborg voor « {item} ». Registreer een andere kaart vanuit de reservatie."],
    deposit_failed_owner: ["Waarborg niet geblokkeerd: « {item} »", "De waarborg voor « {item} » kon niet op de kaart van de huurder geblokkeerd worden. De huurder kan een andere kaart registreren; anders vraag je de waarborg bij het ophalen."],
    deposit_released: ["Waarborg vrijgegeven: « {item} »", "De waarborg voor « {item} » is vrijgegeven: het bedrag is niet langer geblokkeerd op je kaart."],
    deposit_claimed: ["Deel van de waarborg ingehouden: « {item} »", "{actor} heeft een deel van de waarborg voor « {item} » ingehouden. Bedrag en reden staan in de reservatie."],
    request: ["Nieuwe aanvraag voor « {item} »", "{actor} wil « {item} » huren. Antwoord snel: onbehandelde aanvragen vervallen."],
    accepted: ["Reservatie aanvaard: « {item} »", "{actor} heeft je aanvraag aanvaard. Moet je online betalen, doe het dan snel om je data te houden."],
    declined: ["Aanvraag geweigerd: « {item} »", "{actor} kan « {item} » op die data niet uitlenen. Misschien heeft een andere buur het!"],
    cancelled: ["Reservatie geannuleerd: « {item} »", "{actor} heeft de reservatie van « {item} » geannuleerd."],
    message: ["Nieuw bericht van {actor}", "{actor} schreef je over « {item} »."],
    review: ["Nieuwe review van {actor}", "{actor} gaf een review na het huren van « {item} ». Je ziet hem op je profiel."],
    review_request: ["Hoe verliep de huur? « {item} »", "De huur van « {item} » is afgelopen. Geef een review over {actor}: je hebt 48 uur. Jullie twee reviews worden samen gepubliceerd."],
    review_reminder: ["Laatste dag voor je review: « {item} »", "Vandaag is de laatste dag om je review over {actor} te geven na de huur van « {item} ». Het duurt 30 seconden en helpt de hele gemeenschap."],
    review_waiting: ["{actor} heeft een review gegeven", "{actor} gaf een review na de huur van « {item} ». Geef de jouwe om beide te zien: ze worden samen gepubliceerd."],
    paid: ["Betaling ontvangen: « {item} »", "{actor} heeft de huur van « {item} » betaald. Het geld komt de dag na het einde van de huur in je spaarpot."],
    reset: ["Je Yuniid-wachtwoord opnieuw instellen", "Open deze link om een nieuw wachtwoord te kiezen (1 uur geldig):"],
    open: "Openen op Yuniid", footer: "Je krijgt deze e-mail omdat je een Yuniid-account hebt. Je kan deze e-mails uitzetten in je profiel.",
  },
  en: {
    check_pickup: ["Pickup check: “{item}”", "{actor} photographed “{item}” at pickup and confirms it's in perfect working order."],
    check_pickup_issues: ["Pickup check: “{item}”", "{actor} photographed “{item}” at pickup and noted remarks about its condition. Have a look in the booking."],
    check_return: ["Return check: “{item}”", "{actor} photographed “{item}” at return: all good."],
    check_return_issues: ["Return check: “{item}”", "{actor} photographed “{item}” at return and noted remarks. Have a look in the booking."],
    deposit_failed: ["Deposit not held: “{item}”", "Your card declined the deposit hold for “{item}”. Save another card from the booking."],
    deposit_failed_owner: ["Deposit not held: “{item}”", "The deposit for “{item}” couldn't be held on the renter's card. They can save another card; otherwise ask for the deposit in person."],
    deposit_released: ["Deposit released: “{item}”", "The deposit for “{item}” is released: the amount is no longer held on your card."],
    deposit_claimed: ["Part of the deposit kept: “{item}”", "{actor} kept part of the deposit for “{item}”. The amount and reason are in the booking."],
    request: ["New request for “{item}”", "{actor} would like to rent “{item}”. Reply soon: unanswered requests expire."],
    accepted: ["Booking accepted: “{item}”", "{actor} accepted your request. If online payment is asked, pay soon to keep your dates."],
    paid: ["Payment received: “{item}”", "{actor} paid for “{item}”. The money lands in your wallet the day after the rental ends."],
    declined: ["Request declined: “{item}”", "{actor} can't lend “{item}” on those dates. Another neighbour might have one!"],
    cancelled: ["Booking cancelled: “{item}”", "{actor} cancelled the booking for “{item}”."],
    message: ["New message from {actor}", "{actor} wrote to you about “{item}”."],
    review: ["New review from {actor}", "{actor} left a review after renting “{item}”. It's on your profile."],
    review_request: ["How did the rental go? “{item}”", "The rental of “{item}” is over. Leave a review of {actor}: you have 48 hours. Both your reviews are published together."],
    review_reminder: ["Last day for your review: “{item}”", "Today is the last day to review {actor} after renting “{item}”. It takes 30 seconds and helps the whole community."],
    review_waiting: ["{actor} left a review", "{actor} left a review after renting “{item}”. Leave yours to see both: they're published together."],
    reset: ["Reset your Yuniid password", "To choose a new password, open this link (valid for 1 hour):"],
    open: "Open on Yuniid", footer: "You're getting this email because you have a Yuniid account. You can turn these emails off in your profile.",
  },
};
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export async function sendEmail(env, to, lang, kind, vars, link) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) return false;
  const d = T[lang] || T.fr;
  const [subject, line] = d[kind].map((s) => fill(s, vars));
  const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;color:#141414">
    <div style="display:inline-block;background:#FFD21A;border:2px solid #141414;border-radius:14px;padding:4px 14px;font-weight:800;font-size:20px">yuniid</div>
    <p style="font-size:16px;line-height:1.5;margin:24px 0">${esc(line)}</p>
    <a href="${esc(link)}" style="display:inline-block;background:#141414;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:99px">${esc(d.open)}</a>
    <p style="font-size:12px;color:#6b6b6b;margin-top:32px">${esc(d.footer)}</p></div>`;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.EMAIL_FROM, to: [to], subject, html, text: `${line}\n\n${link}` }),
  });
  return res.ok;
}

// Enregistre la notification et prévient par e-mail sans retarder la réponse.
export async function notify(env, { userId, kind, bookingId = null, actor = "", item = "" }) {
  await env.DB.prepare("INSERT INTO notifications (id, user_id, kind, booking_id, actor, item_title, created_at) VALUES (?,?,?,?,?,?,?)")
    .bind(uid(10), userId, kind, bookingId, actor, item, nowIso()).run();
  const u = await env.DB.prepare("SELECT email, lang, email_notifications FROM users WHERE id = ?").bind(userId).first();
  if (!u || !u.email_notifications) return;
  // Un seul e-mail par conversation et par heure pour les messages.
  if (kind === "message") {
    const recent = await env.DB.prepare("SELECT COUNT(*) n FROM notifications WHERE user_id=? AND booking_id=? AND kind='message' AND created_at > ?")
      .bind(userId, bookingId, new Date(Date.now() - 3600e3).toISOString()).first();
    if (recent.n > 1) return;
  }
  const origin = env.PUBLIC_ORIGIN || "";
  const job = sendEmail(env, u.email, u.lang, kind, { actor, item }, `${origin}/#/reservation/${bookingId}`).catch((e) => console.error("email", e));
  if (env.ctx) env.ctx.waitUntil(job); else await job;
}

export async function list(request, env, user) {
  const rows = (await env.DB.prepare("SELECT id, kind, booking_id, actor, item_title, read_at, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 40").bind(user.id).all()).results;
  return rows;
}
