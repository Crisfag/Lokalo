// Paiement en ligne avec Stripe : carte et Bancontact.
//
// Modèle « paiement séparé du virement » (Stripe Connect, comptes Express) :
// 1. le propriétaire active les paiements dans Yuniid (nom, adresse, IBAN) ; Yuniid lui ouvre un compte Stripe invisible ;
// 2. la personne qui loue paie sur la page sécurisée de Stripe (prix + frais de service), ou avec sa cagnotte ;
// 3. Yuniid garde l'argent pendant la location ;
// 4. le lendemain de la fin, Yuniid vire le prix dans la cagnotte du propriétaire (son compte Stripe) et garde les frais ;
// 5. le propriétaire vire sa cagnotte vers sa banque quand il veut (voir wallet.js).
// Une annulation avant le virement rembourse tout.
import { json, fail, body, str, nowIso, today, feePercent } from "./util.js";
import { requireUser } from "./auth.js";
import { notify } from "./notify.js";
import { cardSaved } from "./deposit.js";
import { identityEvent, feePaid } from "./identity.js";

export const stripeOn = (env) => !!env.STRIPE_SECRET_KEY;
const API = (env) => (env.STRIPE_API_BASE || "https://api.stripe.com").replace(/\/$/, "");
const FILES = (env) => (env.STRIPE_FILES_BASE || env.STRIPE_API_BASE || "https://files.stripe.com").replace(/\/$/, "");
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

// ---------- Propriétaire : paiements en ligne et cagnotte ----------
// Comme sur Vinted : le loueur ne crée aucun compte Stripe. Il remplit un formulaire dans Yuniid
// (nom, date de naissance, adresse, IBAN) ; Yuniid ouvre pour lui un compte Stripe « sans tableau
// de bord » et lui transmet ces infos. Stripe ne demande une pièce d'identité que si la loi l'exige
// (montants, contrôle anti-blanchiment) : Yuniid la demande alors, dans Yuniid.
const CONTROLLER = {
  stripe_dashboard: { type: "none" }, requirement_collection: "application",
  fees: { payer: "application" }, losses: { payments: "application" },
};
const isReady = (a) => !!(a && a.payouts_enabled && a.capabilities && a.capabilities.transfers === "active");

// IBAN : format et clé de contrôle (modulo 97).
export function cleanIban(v) { return String(v || "").replace(/\s+/g, "").toUpperCase(); }
export function ibanOk(iban) {
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban)) return false;
  const r = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let m = 0; for (const d of r) m = (m * 10 + Number(d)) % 97;
  return m === 1;
}
// Téléphone belge vers le format international : 0470 12 34 56 → +32470123456.
function phoneE164(v) {
  const d = String(v || "").replace(/[^\d+]/g, "");
  if (/^\+\d{8,15}$/.test(d)) return d;
  if (/^00\d{8,15}$/.test(d)) return "+" + d.slice(2);
  if (/^0\d{8,9}$/.test(d)) return "+32" + d.slice(1);
  return null;
}

// Ce que Stripe attend encore, traduit pour l'écran : identity, iban, document.
function needsOf(a) {
  const req = a.requirements || {};
  const due = [...(req.currently_due || []), ...(req.past_due || [])];
  const needs = new Set();
  for (const f of due) {
    if (f === "external_account") needs.add("iban");
    else if (f.includes("verification.document") || f.includes("verification.additional_document")) needs.add("document");
    else needs.add("identity");
  }
  return [...needs];
}
function bankOf(a) {
  const ba = a.external_accounts && a.external_accounts.data && a.external_accounts.data[0];
  return ba ? { last4: ba.last4, country: ba.country } : null;
}
function statusOf(env, a) {
  const needs = needsOf(a);
  const ready = isReady(a);
  return {
    enabled: true, account: true, ready, needs,
    verifying: !ready && !needs.length,
    bank: bankOf(a),
    name: a.individual ? `${a.individual.first_name || ""} ${a.individual.last_name || ""}`.trim() : "",
    fee_percent: feePercent(env),
  };
}

async function ownerRow(env, id) {
  return env.DB.prepare("SELECT stripe_account, payouts_ready FROM users WHERE id = ?").bind(id).first();
}
async function syncReady(env, userId, a) {
  await env.DB.prepare("UPDATE users SET payouts_ready = ? WHERE id = ?").bind(isReady(a) ? 1 : 0, userId).run();
}

// GET /api/me/payouts
export async function payoutStatus(request, env) {
  const user = await requireUser(request, env);
  if (!stripeOn(env)) return json({ enabled: false });
  const row = await ownerRow(env, user.id);
  if (!row.stripe_account) return json({ enabled: true, account: false, ready: false, needs: ["identity", "iban"], fee_percent: feePercent(env) });
  try {
    const a = await stripe(env, "GET", `/v1/accounts/${row.stripe_account}`);
    if (isReady(a) !== !!row.payouts_ready) await syncReady(env, user.id, a);
    return json(statusOf(env, a));
  } catch {
    // Stripe injoignable : on garde l'état connu.
    return json({ enabled: true, account: true, ready: !!row.payouts_ready, needs: [], verifying: !row.payouts_ready, fee_percent: feePercent(env) });
  }
}

const bankParams = (iban) => ({ object: "bank_account", country: iban.slice(0, 2), currency: "eur", account_number: iban });
function stripeFail(e) {
  const prm = (e.stripe && e.stripe.param) || "";
  if (prm.includes("external_account") || prm.includes("account_number")) fail(400, "bad_iban");
  if (prm.includes("dob")) fail(400, "bad_dob");
  if (prm.includes("phone")) fail(400, "bad_phone");
  if (prm.includes("address") || prm.includes("postal_code")) fail(400, "bad_address");
  fail(400, "stripe_rejected");
}

// POST /api/me/payouts { first_name, last_name, dob, line1, postal_code, city, phone, iban, accept }
export async function startOnboarding(request, env) {
  if (!stripeOn(env)) fail(400, "payments_off");
  const user = await requireUser(request, env);
  const d = await body(request);
  const first = str(d.first_name, 60), last = str(d.last_name, 60);
  if (!first || !last) fail(400, "name_required");
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d.dob || ""));
  if (!m) fail(400, "bad_dob");
  const [y, mo, da] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const age = (Date.now() - Date.UTC(y, mo - 1, da)) / (365.25 * 864e5);
  if (!(age >= 18 && age < 120)) fail(400, "too_young");
  const line1 = str(d.line1, 120), city = str(d.city, 80), postal = str(d.postal_code, 10);
  if (!line1 || !city || !/^\d{4}$/.test(postal)) fail(400, "bad_address");
  const phone = phoneE164(d.phone);
  if (!phone) fail(400, "bad_phone");
  const iban = cleanIban(d.iban);
  if (!ibanOk(iban)) fail(400, "bad_iban");
  if (d.accept !== true) fail(400, "accept_required");

  const individual = {
    first_name: first, last_name: last, email: user.email, phone,
    dob: { day: da, month: mo, year: y },
    address: { line1, postal_code: postal, city, country: "BE" },
  };
  const tos = { date: Math.floor(Date.now() / 1000), ip: request.headers.get("cf-connecting-ip") || "127.0.0.1" };
  const row = await ownerRow(env, user.id);
  const origin = originOf(env, request);
  let a;
  try {
    if (!row.stripe_account) {
      a = await stripe(env, "POST", "/v1/accounts", {
        controller: CONTROLLER, country: "BE", email: user.email, default_currency: "eur", business_type: "individual",
        capabilities: { transfers: { requested: true } },
        individual, tos_acceptance: tos, external_account: bankParams(iban),
        // Pas de virement automatique : les gains s'accumulent dans la cagnotte.
        settings: { payouts: { schedule: { interval: "manual" } } },
        business_profile: { product_description: "Location de matériel entre particuliers sur Yuniid", mcc: "7394", url: origin || undefined },
        metadata: { user_id: user.id },
      }, `account-${user.id}-${Math.floor(Date.now() / 60000)}`);
      await env.DB.prepare("UPDATE users SET stripe_account = ?, wallet_manual = 1 WHERE id = ?").bind(a.id, user.id).run();
    } else {
      a = await stripe(env, "POST", `/v1/accounts/${row.stripe_account}`, { individual, tos_acceptance: tos });
      const bank = bankOf(a);
      if (!bank || bank.last4 !== iban.slice(-4)) a = await setIban(env, row.stripe_account, iban, a);
    }
  } catch (e) {
    if (e instanceof Error && e.stripe) stripeFail(e);
    throw e;
  }
  a = await stripe(env, "GET", `/v1/accounts/${a.id}`);
  await syncReady(env, user.id, a);
  return json(statusOf(env, a));
}

async function setIban(env, account, iban, a) {
  const old = (a.external_accounts && a.external_accounts.data) || [];
  await stripe(env, "POST", `/v1/accounts/${account}/external_accounts`, { external_account: bankParams(iban), default_for_currency: true });
  for (const ba of old) await stripe(env, "DELETE", `/v1/accounts/${account}/external_accounts/${ba.id}`).catch(() => {});
  return stripe(env, "GET", `/v1/accounts/${account}`);
}

// PUT /api/me/payouts/iban { iban } : changer de compte bancaire.
export async function changeIban(request, env) {
  if (!stripeOn(env)) fail(400, "payments_off");
  const user = await requireUser(request, env);
  const row = await ownerRow(env, user.id);
  if (!row.stripe_account) fail(400, "payouts_needed");
  const iban = cleanIban((await body(request)).iban);
  if (!ibanOk(iban)) fail(400, "bad_iban");
  let a = await stripe(env, "GET", `/v1/accounts/${row.stripe_account}`);
  try { a = await setIban(env, row.stripe_account, iban, a); } catch (e) { if (e.stripe) stripeFail(e); throw e; }
  await syncReady(env, user.id, a);
  return json(statusOf(env, a));
}

// POST /api/me/payouts/document?side=front|back (photo) : pièce d'identité, seulement si Stripe la demande.
export async function uploadDocument(request, env) {
  if (!stripeOn(env)) fail(400, "payments_off");
  const user = await requireUser(request, env);
  const row = await ownerRow(env, user.id);
  if (!row.stripe_account) fail(400, "payouts_needed");
  const side = new URL(request.url).searchParams.get("side") === "back" ? "back" : "front";
  const type = request.headers.get("content-type") || "";
  if (!["image/jpeg", "image/png"].includes(type)) fail(415, "bad_image");
  const buf = await request.arrayBuffer();
  if (buf.byteLength > 8 * 1024 * 1024) fail(413, "image_too_large");
  const fd = new FormData();
  fd.append("purpose", "identity_document");
  fd.append("file", new Blob([buf], { type }), `piece-${side}.${type === "image/png" ? "png" : "jpg"}`);
  const res = await fetch(FILES(env) + "/v1/files", {
    method: "POST", body: fd,
    headers: { authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, "stripe-account": row.stripe_account, "stripe-version": "2024-06-20" },
  });
  const file = await res.json().catch(() => ({}));
  if (!res.ok || !file.id) fail(400, "bad_image");
  let a = await stripe(env, "POST", `/v1/accounts/${row.stripe_account}`, { individual: { verification: { document: { [side]: file.id } } } });
  a = await stripe(env, "GET", `/v1/accounts/${row.stripe_account}`);
  await syncReady(env, user.id, a);
  return json({ side, ...statusOf(env, a) });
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
    payment_intent_data: { transfer_group: `booking_${b.id}`, metadata: { booking_id: b.id }, description: `Yuniid ${b.id}` },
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
// Deux points de réception chez Stripe : événements du compte Yuniid, et événements des comptes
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
  if (event.type.startsWith("identity.verification_session.")) await identityEvent(env, o);
  else if ((event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") && o.metadata && o.metadata.kind === "idfee") await feePaid(env, o);
  else if (event.type === "checkout.session.completed" && o.mode === "setup") await cardSaved(env, o);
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
  if (vers === "identite") to = `/#/verification?retour=1${url.searchParams.get("paye") ? "&paye=1" : ""}`;
  else if (vers === "reservation" && id) to = `/#/reservation/${id}${url.searchParams.get("paye") ? "?paye=1" : url.searchParams.get("caution") ? "?caution=1" : ""}`;
  return Response.redirect(url.origin + to, 302);
}
