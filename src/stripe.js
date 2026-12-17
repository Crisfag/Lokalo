// Paiement en ligne avec Stripe : carte et Bancontact.
//
// Modèle « paiement séparé du virement » (Stripe Connect, comptes Express) :
// 1. le propriétaire ouvre un compte de virement Stripe (une fois) ;
// 2. la personne qui loue paie sur la page sécurisée de Stripe (prix + frais de service), ou avec sa cagnotte ;
// 3. Lokalo garde l'argent pendant la location ;
// 4. le lendemain de la fin, Lokalo vire le prix dans la cagnotte du propriétaire (son compte Stripe) et garde les frais ;
// 5. le propriétaire vire sa cagnotte vers sa banque quand il veut (voir wallet.js).
// Une annulation avant le virement rembourse tout.
import { json, fail, nowIso, today, feePercent } from "./util.js";
import { requireUser } from "./auth.js";
import { notify } from "./notify.js";
import { cardSaved } from "./deposit.js";

export const stripeOn = (env) => !!env.STRIPE_SECRET_KEY;
const API = (env) => (env.STRIPE_API_BASE || "https://api.stripe.com").replace(/\/$/, "");
const originOf = (env, request) => env.PUBLIC_ORIGIN || (request ? new URL(request.url).origin : "");

// Encodage des paramètres à la manière de Stripe : a[b][0][c]=x
function form(obj, prefix = "", out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (Array.isArray(v)) v.forEach((x, i) => (x && typeof x === "object" ? form(x, `${key}[${i}]`, out) : out.append(`${key}[${i}]`, String(x))));
    else if (typeof v === "object") form(v, key, out);
    else out.append(key, String(v));
  }
  return out;
}

// account : agir sur le compte Stripe d'un utilisateur (en-tête Stripe-Account).
export async function stripe(env, method, path, params, idempotencyKey, account) {
  const headers = { authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, "stripe-version": "2024-06-20" };
  if (account) headers["stripe-account"] = account;
  let url = API(env) + path, payload;
  if (params && method === "GET") url += "?" + form(params);
  else if (params) { payload = form(params).toString(); headers["content-type"] = "application/x-www-form-urlencoded"; }
  if (idempotencyKey) headers["idempotency-key"] = idempotencyKey;
  const res = await fetch(url, { method, headers, body: payload });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error("stripe", method, path, res.status, data.error && data.error.message);
    const e = new Error((data.error && data.error.message) || "stripe_error");
    e.stripe = data.error || {};
    throw e;
  }
  return data;
}

// Le paiement en ligne s'applique si Stripe est configuré et que le propriétaire peut recevoir des virements.
export async function ownerOnline(env, ownerId) {
  if (!stripeOn(env)) return false;
  const o = await env.DB.prepare("SELECT payouts_ready FROM users WHERE id = ?").bind(ownerId).first();
  return !!(o && o.payouts_ready);
}
export const onlinePercent = (env, online) => (online ? feePercent(env) : 0);

// Délai pour payer une réservation acceptée : 24 h, ou 3 h si elle commence aujourd'hui ou demain.
export function paymentDeadline(startDay) {
  const t = today();
  const soon = startDay <= new Date(Date.parse(t + "T12:00:00Z") + 864e5).toISOString().slice(0, 10);
  return new Date(Date.now() + (soon ? 3 : 24) * 3600e3).toISOString();
}

// ---------- Propriétaire : compte de virement ----------
const isReady = (a) => !!(a && a.payouts_enabled && a.capabilities && a.capabilities.transfers === "active");

async function ownerRow(env, id) {
  return env.DB.prepare("SELECT stripe_account, payouts_ready FROM users WHERE id = ?").bind(id).first();
}

export async function payoutStatus(request, env) {
  const user = await requireUser(request, env);
  if (!stripeOn(env)) return json({ enabled: false });
  const row = await ownerRow(env, user.id);
  let ready = !!row.payouts_ready, submitted = ready;
  if (row.stripe_account && !ready) {
    try {
      const a = await stripe(env, "GET", `/v1/accounts/${row.stripe_account}`);
      ready = isReady(a); submitted = !!a.details_submitted;
      if (ready) await env.DB.prepare("UPDATE users SET payouts_ready = 1 WHERE id = ?").bind(user.id).run();
    } catch { /* Stripe injoignable : on garde l'état connu */ }
  }
  return json({ enabled: true, account: !!row.stripe_account, ready, submitted, fee_percent: feePercent(env) });
}

export async function startOnboarding(request, env) {
  if (!stripeOn(env)) fail(400, "payments_off");
  const user = await requireUser(request, env);
  const row = await ownerRow(env, user.id);
  let account = row.stripe_account;
  if (!account) {
    const a = await stripe(env, "POST", "/v1/accounts", {
      type: "express", country: "BE", email: user.email, default_currency: "eur", business_type: "individual",
      capabilities: { transfers: { requested: true } },
      // Pas de virement automatique : les gains s'accumulent dans la cagnotte.
      settings: { payouts: { schedule: { interval: "manual" } } },
      business_profile: { product_description: "Location de matériel entre particuliers sur Lokalo", mcc: "7394" },
      metadata: { user_id: user.id },
    }, `account-${user.id}`);
    account = a.id;
    await env.DB.prepare("UPDATE users SET stripe_account = ?, wallet_manual = 1 WHERE id = ?").bind(account, user.id).run();
  }
  const origin = originOf(env, request);
  const link = await stripe(env, "POST", "/v1/account_links", {
    account, type: "account_onboarding",
    refresh_url: `${origin}/stripe/retour?vers=virements`,
    return_url: `${origin}/stripe/retour?vers=virements`,
  });
  return json({ url: link.url });
}

export async function payoutDashboard(request, env) {
  if (!stripeOn(env)) fail(400, "payments_off");
  const user = await requireUser(request, env);
  const row = await ownerRow(env, user.id);
  if (!row.stripe_account) fail(400, "not_allowed");
  const link = await stripe(env, "POST", `/v1/accounts/${row.stripe_account}/login_links`, {});
  return json({ url: link.url });
}

// ---------- Locataire : payer une réservation ----------
export async function pay(request, env, id) {
  if (!stripeOn(env)) fail(400, "payments_off");
  const user = await requireUser(request, env);
  const b = await env.DB.prepare(
    `SELECT b.*, i.title, o.stripe_account FROM bookings b JOIN items i ON i.id = b.item_id JOIN users o ON o.id = b.owner_id WHERE b.id = ?`
  ).bind(id).first();
  if (!b || b.renter_id !== user.id) fail(404, "not_found");
  if (b.status !== "accepted" || b.payment_status !== "due") fail(400, "not_allowed");
  if (b.payment_due_at && b.payment_due_at < nowIso()) fail(400, "payment_late");
  if (!b.stripe_account) fail(400, "payments_off");

  // Une page de paiement encore ouverte est réutilisée.
  if (b.checkout_id) {
    try {
      const s = await stripe(env, "GET", `/v1/checkout/sessions/${b.checkout_id}`);
      if (s.status === "open" && s.url) return json({ url: s.url });
    } catch { /* on en crée une nouvelle */ }
  }
  const origin = originOf(env, request);
  const now = Date.now();
  const due = b.payment_due_at ? Date.parse(b.payment_due_at) : now + 24 * 3600e3;
  const expires = Math.floor(Math.min(Math.max(due, now + 31 * 60e3), now + 23.5 * 3600e3) / 1000);
  const amount = b.total + b.fee;
  const label = { fr: "Location", nl: "Huur", en: "Rental" }[user.lang] || "Location";
  const s = await stripe(env, "POST", "/v1/checkout/sessions", {
    mode: "payment",
    payment_method_types: ["bancontact", "card"],
    customer_email: user.email,
    locale: ["fr", "nl", "en"].includes(user.lang) ? user.lang : "fr",
    client_reference_id: b.id,
    metadata: { booking_id: b.id },
    expires_at: expires,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: "eur", unit_amount: amount,
        product_data: { name: `${label} : ${b.title}`.slice(0, 250), description: `${b.start_day} → ${b.end_day}` },
      },
    }],
    payment_intent_data: { transfer_group: `booking_${b.id}`, metadata: { booking_id: b.id }, description: `Lokalo ${b.id}` },
    success_url: `${origin}/stripe/retour?vers=reservation&id=${b.id}&paye=1`,
    cancel_url: `${origin}/stripe/retour?vers=reservation&id=${b.id}`,
  }, `checkout-${b.id}-${Math.floor(now / 60000)}`);
  await env.DB.prepare("UPDATE bookings SET checkout_id = ?, updated_at = ? WHERE id = ?").bind(s.id, nowIso(), b.id).run();
  return json({ url: s.url });
}

// Remboursement complet (annulation avant le virement au propriétaire).
// Payé avec la cagnotte : l'argent retourne dans la cagnotte.
export async function refundBooking(env, b) {
  if (!stripeOn(env) || b.payment_status !== "paid") return false;
  if (b.paid_with === "wallet") {
    const r = await env.DB.prepare("SELECT stripe_account FROM users WHERE id = ?").bind(b.renter_id).first();
    if (!r || !r.stripe_account) return false;
    await stripe(env, "POST", "/v1/transfers", {
      amount: b.total + b.fee, currency: "eur", destination: r.stripe_account,
      transfer_group: `booking_${b.id}`, metadata: { booking_id: b.id, kind: "refund" },
    }, `refund-${b.id}`);
  } else {
    if (!b.payment_intent) return false;
    await stripe(env, "POST", "/v1/refunds", { payment_intent: b.payment_intent, metadata: { booking_id: b.id } }, `refund-${b.id}`);
  }
  await env.DB.prepare("UPDATE bookings SET payment_status = 'refunded', updated_at = ? WHERE id = ?").bind(nowIso(), b.id).run();
  return true;
}

// Virements aux propriétaires pour les locations terminées et payées.
export async function processTransfers(env) {
  if (!stripeOn(env)) return 0;
  const rows = (await env.DB.prepare(
    `SELECT b.id, b.total, b.charge_id, b.owner_id, u.stripe_account FROM bookings b JOIN users u ON u.id = b.owner_id
      WHERE b.status = 'completed' AND b.payment_status = 'paid' AND b.charge_id IS NOT NULL AND u.stripe_account IS NOT NULL LIMIT 25`
  ).all()).results;
  let done = 0;
  for (const r of rows) {
    try {
      const tr = r.total > 0 ? await stripe(env, "POST", "/v1/transfers", {
        amount: r.total, currency: "eur", destination: r.stripe_account,
        source_transaction: r.charge_id, transfer_group: `booking_${r.id}`, metadata: { booking_id: r.id },
      }, `transfer-${r.id}`) : { id: null };
      await env.DB.prepare("UPDATE bookings SET payment_status = 'transferred', transfer_id = ?, updated_at = ? WHERE id = ?").bind(tr.id, nowIso(), r.id).run();
      done++;
    } catch (e) { console.error("transfer", r.id, e.message); }
  }
  return done;
}

// ---------- Webhook ----------
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
// Deux points de réception chez Stripe : événements du compte Lokalo, et événements des comptes
// des propriétaires (Connect). Chacun a sa propre clé de signature.
async function verify(env, raw, header) {
  for (const secret of [env.STRIPE_WEBHOOK_SECRET, env.STRIPE_CONNECT_WEBHOOK_SECRET]) {
    if (secret && (await verifyWith(secret, raw, header))) return true;
  }
  return false;
}
async function verifyWith(secret, raw, header) {
  if (!header) return false;
  const parts = {};
  const sigs = [];
  for (const p of header.split(",")) {
    const [k, v] = p.split("=");
    if (k === "t") parts.t = v; else if (k === "v1") sigs.push(v);
  }
  if (!parts.t || !sigs.length || Math.abs(Date.now() / 1000 - Number(parts.t)) > 300) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const expected = hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${parts.t}.${raw}`)));
  return sigs.some((s) => s.length === expected.length && [...s].reduce((acc, c, i) => acc | (c.charCodeAt(0) ^ expected.charCodeAt(i)), 0) === 0);
}

async function markPaid(env, session) {
  const id = session.metadata && session.metadata.booking_id;
  if (!id || session.payment_status !== "paid") return;
  const b = await env.DB.prepare("SELECT b.*, i.title FROM bookings b JOIN items i ON i.id = b.item_id WHERE b.id = ?").bind(id).first();
  if (!b || ["paid", "transferred", "refunded"].includes(b.payment_status)) return;
  const pi = await stripe(env, "GET", `/v1/payment_intents/${session.payment_intent}`);
  const charge = typeof pi.latest_charge === "string" ? pi.latest_charge : pi.latest_charge && pi.latest_charge.id;
  await env.DB.prepare("UPDATE bookings SET payment_status = 'paid', paid_with = 'card', payment_intent = ?, charge_id = ?, paid_at = ?, updated_at = ? WHERE id = ?")
    .bind(session.payment_intent, charge || null, nowIso(), nowIso(), id).run();
  // Payé trop tard (réservation expirée ou annulée entre-temps) : remboursement automatique.
  if (b.status !== "accepted") {
    await refundBooking(env, { ...b, payment_status: "paid", payment_intent: session.payment_intent });
    return;
  }
  const renter = await env.DB.prepare("SELECT name FROM users WHERE id = ?").bind(b.renter_id).first();
  await notify(env, { userId: b.owner_id, kind: "paid", bookingId: id, actor: (renter ? renter.name : "").split(" ")[0], item: b.title });
}

export async function webhook(request, env) {
  const raw = await request.text();
  if (!(await verify(env, raw, request.headers.get("stripe-signature")))) return json({ error: "bad_signature" }, 400);
  const event = JSON.parse(raw);
  if (await env.DB.prepare("SELECT 1 FROM stripe_events WHERE id = ?").bind(event.id).first()) return json({ received: true });
  const o = event.data && event.data.object;
  if (event.type === "checkout.session.completed" && o.mode === "setup") await cardSaved(env, o);
  else if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") await markPaid(env, o);
  else if (event.type === "account.updated") {
    await env.DB.prepare("UPDATE users SET payouts_ready = ? WHERE stripe_account = ?").bind(isReady(o) ? 1 : 0, o.id).run();
  }
  // Enregistré seulement une fois traité : en cas d'erreur, Stripe renverra l'événement.
  await env.DB.prepare("INSERT OR IGNORE INTO stripe_events (id, type, created_at) VALUES (?,?,?)").bind(event.id, event.type, nowIso()).run();
  return json({ received: true });
}

// Retours depuis Stripe vers les pages du site (Stripe n'accepte que de vraies adresses, pas les #).
export function backFromStripe(url) {
  const vers = url.searchParams.get("vers");
  const id = (url.searchParams.get("id") || "").replace(/[^a-z0-9]/g, "");
  let to = "/#/espace?tab=earnings";
  if (vers === "reservation" && id) to = `/#/reservation/${id}${url.searchParams.get("paye") ? "?paye=1" : url.searchParams.get("caution") ? "?caution=1" : ""}`;
  return Response.redirect(url.origin + to, 302);
}
