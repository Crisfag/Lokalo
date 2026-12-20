// Caution bloquée par carte (option du propriétaire, objet payé en ligne).
//
// 1. Après le paiement, la personne qui loue enregistre une carte chez Stripe (rien n'est débité).
// 2. La veille du début de la location, le montant de la caution est bloqué sur cette carte.
//    Une autorisation carte dure 7 jours : pour une longue location, elle est renouvelée.
// 3. Au retour, le propriétaire a 48 h pour libérer la caution ou en retenir une partie (avec une raison).
//    Sans réponse, elle est libérée automatiquement.
// Bancontact ne permet pas de bloquer un montant : la caution se fait toujours par carte.
import { json, fail, body, nowIso, today, addDays, str } from "./util.js";
import { requireUser } from "./auth.js";
import { notify } from "./notify.js";
import { stripe, stripeOn } from "./stripe.js";

const CLAIM_WINDOW_H = 48;
const RENEW_AFTER_D = 6;
const originOf = (env, request) => env.PUBLIC_ORIGIN || (request ? new URL(request.url).origin : "");

async function tell(env, b, userId, kind, actorId) {
  const [it, actor] = await Promise.all([
    env.DB.prepare("SELECT title FROM items WHERE id = ?").bind(b.item_id).first(),
    actorId ? env.DB.prepare("SELECT name FROM users WHERE id = ?").bind(actorId).first() : null,
  ]);
  await notify(env, { userId, kind, bookingId: b.id, actor: actor ? actor.name.split(" ")[0] : "Yuniid", item: it ? it.title : "" });
}

async function customerOf(env, user) {
  const row = await env.DB.prepare("SELECT stripe_customer FROM users WHERE id = ?").bind(user.id).first();
  if (row && row.stripe_customer) return row.stripe_customer;
  const c = await stripe(env, "POST", "/v1/customers", { email: user.email, name: user.name, metadata: { user_id: user.id } }, `customer-${user.id}`);
  await env.DB.prepare("UPDATE users SET stripe_customer = ? WHERE id = ?").bind(c.id, user.id).run();
  return c.id;
}

// Locataire : enregistrer sa carte pour la caution (page sécurisée de Stripe).
export async function saveCard(request, env, id) {
  if (!stripeOn(env)) fail(400, "payments_off");
  const user = await requireUser(request, env);
  const b = await env.DB.prepare("SELECT b.*, i.title FROM bookings b JOIN items i ON i.id = b.item_id WHERE b.id = ?").bind(id).first();
  if (!b || b.renter_id !== user.id) fail(404, "not_found");
  if (b.status !== "accepted" || !b.deposit_hold || !["card_needed", "failed", "card_saved"].includes(b.deposit_status)) fail(400, "not_allowed");
  if (b.payment_status === "due") fail(400, "not_paid");
  const customer = await customerOf(env, user);
  const origin = originOf(env, request);
  const s = await stripe(env, "POST", "/v1/checkout/sessions", {
    mode: "setup",
    payment_method_types: ["card"],
    customer,
    locale: ["fr", "nl", "en"].includes(user.lang) ? user.lang : "fr",
    client_reference_id: b.id,
    metadata: { booking_id: b.id, kind: "deposit" },
    setup_intent_data: { metadata: { booking_id: b.id, kind: "deposit" }, description: `Yuniid caution ${b.id}` },
    success_url: `${origin}/stripe/retour?vers=reservation&id=${b.id}&caution=1`,
    cancel_url: `${origin}/stripe/retour?vers=reservation&id=${b.id}`,
  }, `deposit-card-${b.id}-${Math.floor(Date.now() / 60000)}`);
  await env.DB.prepare("UPDATE bookings SET deposit_setup_id = ?, updated_at = ? WHERE id = ?").bind(s.id, nowIso(), b.id).run();
  return json({ url: s.url });
}

// Webhook : carte enregistrée.
export async function cardSaved(env, session) {
  const id = session.metadata && session.metadata.booking_id;
  if (!id || !session.setup_intent) return;
  const si = await stripe(env, "GET", `/v1/setup_intents/${session.setup_intent}`);
  const pm = typeof si.payment_method === "string" ? si.payment_method : si.payment_method && si.payment_method.id;
  if (!pm) return;
  const res = await env.DB.prepare(
    "UPDATE bookings SET deposit_pm = ?, deposit_status = 'card_saved', updated_at = ? WHERE id = ? AND status = 'accepted' AND deposit_status IN ('card_needed','failed','card_saved')"
  ).bind(pm, nowIso(), id).run();
  if (!res.meta.changes) return;
  const b = await env.DB.prepare("SELECT * FROM bookings WHERE id = ?").bind(id).first();
  if (b.start_day <= addDays(today(), 1)) await placeHold(env, b);
}

// Bloque le montant sur la carte enregistrée. Renvoie true si c'est fait.
async function placeHold(env, b) {
  const cust = await env.DB.prepare("SELECT stripe_customer FROM users WHERE id = ?").bind(b.renter_id).first();
  try {
    const pi = await stripe(env, "POST", "/v1/payment_intents", {
      amount: b.deposit, currency: "eur", customer: cust.stripe_customer, payment_method: b.deposit_pm,
      payment_method_types: ["card"], capture_method: "manual", confirm: true, off_session: true,
      description: `Yuniid caution ${b.id}`, transfer_group: `booking_${b.id}`, metadata: { booking_id: b.id, kind: "deposit" },
    }, `hold-${b.id}-${b.deposit_held_at || "first"}`);
    if (pi.status !== "requires_capture") throw new Error("hold_" + pi.status);
    const old = b.deposit_status === "held" ? b.deposit_intent : null;
    await env.DB.prepare("UPDATE bookings SET deposit_status = 'held', deposit_intent = ?, deposit_held_at = ?, updated_at = ? WHERE id = ?")
      .bind(pi.id, nowIso(), nowIso(), b.id).run();
    // Renouvellement : l'ancienne autorisation est libérée une fois la nouvelle en place.
    if (old && old !== pi.id) await stripe(env, "POST", `/v1/payment_intents/${old}/cancel`, {}, `cancel-${old}`).catch(() => {});
    return true;
  } catch (e) {
    console.error("deposit hold", b.id, e.message);
    // Un renouvellement raté garde l'autorisation en cours jusqu'à son expiration.
    if (b.deposit_status !== "held") {
      await env.DB.prepare("UPDATE bookings SET deposit_status = 'failed', updated_at = ? WHERE id = ?").bind(nowIso(), b.id).run();
      await tell(env, b, b.renter_id, "deposit_failed");
      await tell(env, b, b.owner_id, "deposit_failed_owner");
    }
    return false;
  }
}

async function release(env, b, notifyRenter = true) {
  if (b.deposit_status === "held" && b.deposit_intent) {
    await stripe(env, "POST", `/v1/payment_intents/${b.deposit_intent}/cancel`, {}, `cancel-${b.deposit_intent}`);
  }
  // Une seule libération compte, même si deux tâches passent en même temps.
  const res = await env.DB.prepare("UPDATE bookings SET deposit_status = 'released', updated_at = ? WHERE id = ? AND deposit_status = ?").bind(nowIso(), b.id, b.deposit_status).run();
  if (res.meta.changes && notifyRenter && b.deposit_status === "held") await tell(env, b, b.renter_id, "deposit_released");
}

// Retour certifié en parfait état : la caution est libérée sans attendre.
export async function releaseDeposit(env, id) {
  const b = await env.DB.prepare("SELECT * FROM bookings WHERE id = ?").bind(id).first();
  if (!b || !b.deposit_hold || ["none", "released", "claimed"].includes(b.deposit_status)) return;
  if (b.deposit_status === "held" && !stripeOn(env)) return;
  await release(env, b);
}

// Annulation de la réservation : rien n'est bloqué, ou on libère.
export async function cancelDeposit(env, b) {
  if (!b.deposit_hold || ["none", "released", "claimed"].includes(b.deposit_status)) return;
  if (b.deposit_status === "held") return release(env, b, false);
  await env.DB.prepare("UPDATE bookings SET deposit_status = 'none' WHERE id = ?").bind(b.id).run();
}

// Fin de location : le délai pour signaler un dégât commence.
export async function startClaimWindow(env, id) {
  await env.DB.prepare("UPDATE bookings SET deposit_release_at = ? WHERE id = ? AND deposit_status = 'held' AND deposit_release_at IS NULL")
    .bind(new Date(Date.now() + CLAIM_WINDOW_H * 3600e3).toISOString(), id).run();
}

// Propriétaire : libérer la caution ou en retenir une partie.
export async function decide(request, env, id) {
  if (!stripeOn(env)) fail(400, "payments_off");
  const user = await requireUser(request, env);
  const b = await env.DB.prepare("SELECT b.*, u.stripe_account FROM bookings b JOIN users u ON u.id = b.owner_id WHERE b.id = ?").bind(id).first();
  if (!b || b.owner_id !== user.id) fail(404, "not_found");
  if (b.status !== "completed" || b.deposit_status !== "held") fail(400, "deposit_not_held");
  if (b.deposit_release_at && b.deposit_release_at < nowIso()) fail(400, "claim_window_over");
  const v = await body(request);
  if (v.action === "release") { await release(env, b); return json({ deposit_status: "released" }); }
  if (v.action !== "claim") fail(400, "bad_action");
  // Retenir une partie de la caution demande une preuve : l'état des lieux au retour.
  const ret = await env.DB.prepare("SELECT ok FROM condition_reports WHERE booking_id = ? AND kind = 'return'").bind(id).first();
  if (!ret) fail(400, "return_check_needed");
  if (ret.ok) fail(400, "returned_ok");
  const amount = Math.round(Number(v.amount) * 100);
  const reason = str(v.reason, 1000);
  if (!(amount > 0)) fail(400, "bad_amount");
  if (amount > b.deposit) fail(400, "claim_too_high");
  if (reason.length < 10) fail(400, "reason_required");
  const pi = await stripe(env, "POST", `/v1/payment_intents/${b.deposit_intent}/capture`, { amount_to_capture: amount }, `capture-${b.id}`);
  const charge = typeof pi.latest_charge === "string" ? pi.latest_charge : pi.latest_charge && pi.latest_charge.id;
  await env.DB.prepare("UPDATE bookings SET deposit_status = 'claimed', deposit_claim = ?, deposit_claim_reason = ?, updated_at = ? WHERE id = ?")
    .bind(amount, reason, nowIso(), b.id).run();
  // Le montant retenu revient en entier au propriétaire.
  try {
    const tr = await stripe(env, "POST", "/v1/transfers", {
      amount, currency: "eur", destination: b.stripe_account, source_transaction: charge,
      transfer_group: `booking_${b.id}`, metadata: { booking_id: b.id, kind: "deposit" },
    }, `deposit-transfer-${b.id}`);
    await env.DB.prepare("UPDATE bookings SET deposit_transfer_id = ? WHERE id = ?").bind(tr.id, b.id).run();
  } catch (e) { console.error("deposit transfer", b.id, e.message); }
  await tell(env, b, b.renter_id, "deposit_claimed", user.id);
  return json({ deposit_status: "claimed", claimed: amount });
}

// Tâche planifiée : bloquer, renouveler, libérer.
export async function processDeposits(env) {
  if (!stripeOn(env)) return;
  const now = nowIso(), tomorrow = addDays(today(), 1);
  // Locations terminées : la carte enregistrée sans blocage ne sert plus ; le délai de 48 h démarre.
  await env.DB.batch([
    env.DB.prepare("UPDATE bookings SET deposit_status = 'released' WHERE status = 'completed' AND deposit_status IN ('card_saved','card_needed','failed')"),
    env.DB.prepare("UPDATE bookings SET deposit_release_at = ? WHERE status = 'completed' AND deposit_status = 'held' AND deposit_release_at IS NULL")
      .bind(new Date(Date.now() + CLAIM_WINDOW_H * 3600e3).toISOString()),
  ]);
  const toHold = (await env.DB.prepare(
    "SELECT * FROM bookings WHERE status = 'accepted' AND deposit_status = 'card_saved' AND payment_status != 'due' AND start_day <= ? LIMIT 25"
  ).bind(tomorrow).all()).results;
  for (const b of toHold) await placeHold(env, b);
  const toRenew = (await env.DB.prepare(
    `SELECT * FROM bookings WHERE deposit_status = 'held' AND deposit_held_at < ?
      AND (status = 'accepted' OR (status = 'completed' AND deposit_release_at > ?)) LIMIT 25`
  ).bind(new Date(Date.now() - RENEW_AFTER_D * 864e5).toISOString(), now).all()).results;
  for (const b of toRenew) await placeHold(env, b);
  const toRelease = (await env.DB.prepare(
    "SELECT * FROM bookings WHERE status = 'completed' AND deposit_status = 'held' AND deposit_release_at < ? LIMIT 25"
  ).bind(now).all()).results;
  for (const b of toRelease) await release(env, b).catch((e) => console.error("deposit release", b.id, e.message));
}
