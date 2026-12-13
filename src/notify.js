// Notifications dans l'application et, si une clé Resend est configurée, par e-mail.
import { uid, nowIso } from "./util.js";

const T = {
  fr: {
    request: ["Nouvelle demande pour « {item} »", "{actor} aimerait louer « {item} ». Réponds vite : les demandes non traitées expirent."],
    accepted: ["Réservation confirmée : « {item} »", "{actor} a accepté ta demande. Les coordonnées sont visibles dans ta réservation."],
    declined: ["Demande refusée : « {item} »", "{actor} ne peut pas te prêter « {item} » à ces dates. D'autres voisins l'ont peut-être !"],
    cancelled: ["Réservation annulée : « {item} »", "{actor} a annulé la réservation de « {item} »."],
    message: ["Nouveau message de {actor}", "{actor} t'a écrit à propos de « {item} »."],
    review: ["Nouvel avis de {actor}", "{actor} a laissé un avis après la location de « {item} »."],
    reset: ["Réinitialiser ton mot de passe Lokalo", "Pour choisir un nouveau mot de passe, ouvre ce lien (valable 1 heure) :"],
    open: "Ouvrir sur Lokalo", footer: "Tu reçois cet e-mail car tu as un compte Lokalo. Tu peux couper ces e-mails dans ton profil.",
  },
  nl: {
    request: ["Nieuwe aanvraag voor « {item} »", "{actor} wil « {item} » huren. Antwoord snel: onbehandelde aanvragen vervallen."],
    accepted: ["Reservatie bevestigd: « {item} »", "{actor} heeft je aanvraag aanvaard. De contactgegevens staan in je reservatie."],
    declined: ["Aanvraag geweigerd: « {item} »", "{actor} kan « {item} » op die data niet uitlenen. Misschien heeft een andere buur het!"],
    cancelled: ["Reservatie geannuleerd: « {item} »", "{actor} heeft de reservatie van « {item} » geannuleerd."],
    message: ["Nieuw bericht van {actor}", "{actor} schreef je over « {item} »."],
    review: ["Nieuwe review van {actor}", "{actor} gaf een review na het huren van « {item} »."],
    reset: ["Je Lokalo-wachtwoord opnieuw instellen", "Open deze link om een nieuw wachtwoord te kiezen (1 uur geldig):"],
    open: "Openen op Lokalo", footer: "Je krijgt deze e-mail omdat je een Lokalo-account hebt. Je kan deze e-mails uitzetten in je profiel.",
  },
  en: {
    request: ["New request for “{item}”", "{actor} would like to rent “{item}”. Reply soon: unanswered requests expire."],
    accepted: ["Booking confirmed: “{item}”", "{actor} accepted your request. Contact details are in your booking."],
    declined: ["Request declined: “{item}”", "{actor} can't lend “{item}” on those dates. Another neighbour might have one!"],
    cancelled: ["Booking cancelled: “{item}”", "{actor} cancelled the booking for “{item}”."],
    message: ["New message from {actor}", "{actor} wrote to you about “{item}”."],
    review: ["New review from {actor}", "{actor} left a review after renting “{item}”."],
    reset: ["Reset your Lokalo password", "To choose a new password, open this link (valid for 1 hour):"],
    open: "Open on Lokalo", footer: "You're getting this email because you have a Lokalo account. You can turn these emails off in your profile.",
  },
};
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export async function sendEmail(env, to, lang, kind, vars, link) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) return false;
  const d = T[lang] || T.fr;
  const [subject, line] = d[kind].map((s) => fill(s, vars));
  const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;color:#141414">
    <div style="display:inline-block;background:#FFD21A;border:2px solid #141414;border-radius:14px;padding:4px 14px;font-weight:800;font-size:20px">lokalo</div>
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
