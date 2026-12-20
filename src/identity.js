// Vérification d'identité avant la première location (badge « Membre vérifié »).
//
// 1. Le locataire paie une seule fois de petits frais de vérification (ID_FEE, en centimes ; 199 par défaut),
//    sur la page de paiement de Stripe (Bancontact ou carte).
// 2. Il passe la vérification de Stripe Identity : photo recto/verso de sa carte d'identité (ou passeport,
//    permis de conduire) et selfie en direct. Stripe vérifie que le document est authentique et que le
//    visage correspond, et garde ces données ; Yuniid ne les voit jamais.
// 3. Yuniid reçoit le résultat, le nom vérifié (montré au propriétaire d'une location confirmée) et la date de
//    naissance, utilisée seulement pour vérifier les 18 ans et jamais enregistrée.
// Un essai raté (photo floue, visage différent…) peut être refait sans repayer, jusqu'à MAX_ATTEMPTS essais.
// La vérification n'est exigée que si ID_VERIFY = "1" (à activer une fois Stripe Identity accepté).
import { json, fail, nowIso } from "./util.js";
import { requireUser } from "./auth.js";
import { stripe, stripeOn } from "./stripe.js";

export const MAX_ATTEMPTS = 3;
export const idRequired = (env) => env.ID_VERIFY === "1" && stripeOn(env);
export const idFee = (env) => Math.max(0, Math.min(1000, Number(env.ID_FEE ?? 199)));
const originOf = (env, request) => env.PUBLIC_ORIGIN || new URL(request.url).origin;
const locale = (u) => (["fr", "nl", "en"].includes(u.lang) ? u.lang : "fr");

async function rowOf(env, id) {
  return env.DB.prepare(
    "SELECT id, email, lang, id_status, id_session, id_fee_checkout, id_fee_paid_at, id_attempts, id_error, id_name, id_verified_at FROM users WHERE id = ?"
  ).bind(id).first();
}

// Ce que le site montre au membre lui-même.
export function identityOf(env, r) {
  return {
    required: idRequired(env),
    fee: idFee(env),
    status: r.id_status || "none",
    verified: r.id_status === "verified",
    fee_paid: !!r.id_fee_paid_at,
    attempts_left: Math.max(0, MAX_ATTEMPTS - (r.id_attempts || 0)),
    error: r.id_error || null,
    name: r.id_status === "verified" ? r.id_name : null,
    verified_at: r.id_verified_at || null,
  };
}

// Pour la réservation : refuse si la vérification est exigée et pas faite.
export function requireVerified(env, user) {
  if (idRequired(env) && user.id_status !== "verified") fail(403, "id_required");
}

const age = (dob, now = new Date()) => {
  if (!dob || !dob.year) return null;
  let a = now.getUTCFullYear() - dob.year;
  if (now.getUTCMonth() + 1 < dob.month || (now.getUTCMonth() + 1 === dob.month && now.getUTCDate() < dob.day)) a--;
  return a;
};

// Met à jour l'état du membre à partir de la session Stripe Identity.
async function applySession(env, userId, vs) {
  const r = await rowOf(env, userId);
  if (!r || r.id_session !== vs.id || r.id_status === "verified") return;
  const set = (fields) => {
    const keys = Object.keys(fields);
    return env.DB.prepare(`UPDATE users SET ${keys.map((k) => `${k} = ?`).join(", ")} WHERE id = ?`).bind(...keys.map((k) => fields[k]), userId).run();
  };
  if (vs.status === "verified") {
    const full = vs.verified_outputs ? vs : await stripe(env, "GET", `/v1/identity/verification_sessions/${vs.id}`, { expand: ["verified_outputs"] });
    const out = full.verified_outputs || {};
    const a = age(out.dob);
    if (a !== null && a < 18) return set({ id_status: "refused", id_error: "underage" });
    const name = [out.first_name, out.last_name].filter(Boolean).join(" ").slice(0, 120) || null;
    return set({ id_status: "verified", id_name: name, id_verified_at: nowIso(), id_error: null });
  }
  if (vs.status === "processing") return set({ id_status: "processing", id_error: null });
  if (vs.status === "requires_input" || vs.status === "canceled") {
    const code = (vs.last_error && vs.last_error.code) || (vs.status === "canceled" ? "canceled" : null);
    // Pas encore commencé (aucune erreur) : on reste à « frais payés ».
    if (!code) return set({ id_status: "paid" });
    const out = (r.id_attempts || 0) >= MAX_ATTEMPTS;
    return set({ id_status: out ? "refused" : "requires_input", id_error: String(code).slice(0, 60) });
  }
}

// GET /api/me/identity  (?sync=1 au retour de Stripe : relit l'état chez Stripe)
export async function status(request, env) {
  const user = await requireUser(request, env);
  let r = await rowOf(env, user.id);
  if (new URL(request.url).searchParams.get("sync") && stripeOn(env)) {
    try {
      if (!r.id_fee_paid_at && r.id_fee_checkout) {
        const s = await stripe(env, "GET", `/v1/checkout/sessions/${r.id_fee_checkout}`);
        await feePaid(env, s);
      }
      if (r.id_session && !["verified", "refused"].includes(r.id_status)) {
        await applySession(env, user.id, await stripe(env, "GET", `/v1/identity/verification_sessions/${r.id_session}`));
      }
    } catch { /* Stripe injoignable : on garde l'état connu */ }
    r = await rowOf(env, user.id);
  }
  return json({ identity: identityOf(env, r) });
}

// POST /api/me/identity/pay : page de paiement des frais uniques.
export async function payFee(request, env) {
  if (!stripeOn(env)) fail(400, "payments_off");
  const user = await requireUser(request, env);
  const r = await rowOf(env, user.id);
  if (r.id_status === "verified") fail(400, "already_verified");
  if (r.id_fee_paid_at) return json({ paid: true });
  const fee = idFee(env);
  if (!fee) {
    await env.DB.prepare("UPDATE users SET id_fee_paid_at = ?, id_fee_amount = 0, id_status = 'paid' WHERE id = ?").bind(nowIso(), user.id).run();
    return json({ paid: true });
  }
  if (r.id_fee_checkout) {
    try {
      const s = await stripe(env, "GET", `/v1/checkout/sessions/${r.id_fee_checkout}`);
      if (s.status === "open" && s.url) return json({ url: s.url });
    } catch { /* on en crée une nouvelle */ }
  }
  const origin = originOf(env, request);
  const name = { fr: "Vérification d'identité (frais uniques)", nl: "Identiteitscontrole (eenmalige kosten)", en: "Identity check (one-time fee)" }[locale(user)];
  const desc = { fr: "Payés une seule fois : badge Membre vérifié pour toutes tes locations.", nl: "Eén keer betaald: badge Geverifieerd lid voor al je huurbeurten.", en: "Paid only once: Verified member badge for all your rentals." }[locale(user)];
  const s = await stripe(env, "POST", "/v1/checkout/sessions", {
    mode: "payment",
    payment_method_types: ["bancontact", "card"],
    customer_email: user.email,
    locale: locale(user),
    client_reference_id: user.id,
    metadata: { kind: "idfee", user_id: user.id },
    line_items: [{ quantity: 1, price_data: { currency: "eur", unit_amount: fee, product_data: { name, description: desc } } }],
    payment_intent_data: { metadata: { kind: "idfee", user_id: user.id }, description: "Yuniid vérification d'identité" },
    success_url: `${origin}/stripe/retour?vers=identite&paye=1`,
    cancel_url: `${origin}/stripe/retour?vers=identite`,
  }, `idfee-${user.id}-${Math.floor(Date.now() / 60000)}`);
  await env.DB.prepare("UPDATE users SET id_fee_checkout = ? WHERE id = ?").bind(s.id, user.id).run();
  return json({ url: s.url });
}

// Frais payés (webhook ou retour de Stripe).
export async function feePaid(env, session) {
  const userId = session.metadata && session.metadata.user_id;
  if (!userId || session.payment_status !== "paid") return;
  await env.DB.prepare(
    "UPDATE users SET id_fee_paid_at = ?, id_fee_amount = ?, id_status = CASE WHEN id_status = 'none' THEN 'paid' ELSE id_status END WHERE id = ? AND id_fee_paid_at IS NULL"
  ).bind(nowIso(), session.amount_total ?? null, userId).run();
}

// POST /api/me/identity/start : ouvre la vérification Stripe Identity (après paiement des frais).
export async function start(request, env) {
  if (!stripeOn(env)) fail(400, "payments_off");
  const user = await requireUser(request, env);
  const r = await rowOf(env, user.id);
  if (r.id_status === "verified") fail(400, "already_verified");
  if (!r.id_fee_paid_at) fail(402, "id_fee_due");
  if (r.id_status === "refused" || (r.id_attempts || 0) >= MAX_ATTEMPTS) fail(400, "id_refused");
  if (r.id_status === "processing") fail(400, "id_processing");
  // Une session commencée mais pas encore envoyée (aucune erreur) est réutilisée sans compter un essai de plus.
  if (r.id_session && r.id_status === "paid") {
    try {
      const vs = await stripe(env, "GET", `/v1/identity/verification_sessions/${r.id_session}`);
      if (vs.status === "requires_input" && !vs.last_error && vs.url) return json({ url: vs.url });
    } catch { /* on en crée une nouvelle */ }
  }
  if (r.id_session) {
    try { await stripe(env, "POST", `/v1/identity/verification_sessions/${r.id_session}/cancel`); } catch { /* déjà terminée */ }
  }
  const vs = await stripe(env, "POST", "/v1/identity/verification_sessions", {
    type: "document",
    client_reference_id: user.id,
    metadata: { user_id: user.id },
    options: { document: { allowed_types: ["id_card", "passport", "driving_license"], require_live_capture: true, require_matching_selfie: true } },
    return_url: `${originOf(env, request)}/stripe/retour?vers=identite`,
  }, `idvs-${user.id}-${(r.id_attempts || 0) + 1}`);
  await env.DB.prepare("UPDATE users SET id_session = ?, id_attempts = id_attempts + 1, id_status = 'paid', id_error = NULL WHERE id = ?").bind(vs.id, user.id).run();
  return json({ url: vs.url });
}

// Événements Stripe Identity (webhook).
export async function identityEvent(env, vs) {
  const userId = vs.metadata && vs.metadata.user_id;
  if (userId) await applySession(env, userId, vs);
}
