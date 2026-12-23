// Vérification d'identité avant la première location (badge « Membre vérifié »).
//
// 1. Le locataire paie une seule fois de petits frais de vérification (ID_FEE, en centimes ; 199 par défaut),
//    sur la page de paiement de Stripe (Bancontact ou carte).
// 2. Il passe la vérification de Stripe Identity : photo recto/verso de sa carte d'identité (ou passeport,
//    permis de conduire) et selfie en direct. Stripe vérifie que le document est authentique et que le
//    visage correspond, et garde ces données ; Yuniid ne les voit jamais.
// 3. Yuniid reçoit le résultat, le nom vérifié (montré au propriétaire d'une location confirmée) et la date de
//    naissance, utilisée seulement pour vérifier les 18 ans et jamais enregistrée.
// Yuniid est réservé aux majeurs : date de naissance déclarée (18 ans ou plus) pour tous, puis, quand ID_VERIFY = "1",
// vérification officielle obligatoire avant de publier une annonce, louer ou accepter une location.
// Un essai raté (photo floue, visage différent…) peut être refait sans repayer, jusqu'à MAX_ATTEMPTS essais.
// La vérification n'est exigée que si ID_VERIFY = "1" (à activer une fois Stripe Identity accepté).
import { json, fail, nowIso } from "./util.js";
import { requireUser } from "./auth.js";
import { stripe, stripeOn } from "./stripe.js";

export const MAX_ATTEMPTS = 3;
export const idRequired = (env) => env.ID_VERIFY === "1" && stripeOn(env);
export const idFee = (env) => Math.max(0, Math.min(1000, Number(env.ID_FEE ?? 199)));
// Lancement : les ID_FREE_FIRST premières vérifications sont offertes (Stripe offre aussi ses 50 premières).
const freeFirst = (env) => Math.max(0, Math.min(10000, Number(env.ID_FREE_FIRST ?? 0)));
export async function feeNow(env) {
  const base = idFee(env), free = freeFirst(env);
  if (!free || !base) return { fee: base, free_left: 0, base };
  const n = (await env.DB.prepare("SELECT COUNT(*) n FROM users WHERE id_fee_paid_at IS NOT NULL AND id_fee_amount = 0").first()).n;
  return n < free ? { fee: 0, free_left: free - n, base } : { fee: base, free_left: 0, base };
}
const originOf = (env, request) => env.PUBLIC_ORIGIN || new URL(request.url).origin;
const locale = (u) => (["fr", "nl", "en"].includes(u.lang) ? u.lang : "fr");

async function rowOf(env, id) {
  return env.DB.prepare(
    "SELECT id, email, lang, id_status, id_session, id_fee_checkout, id_fee_paid_at, id_fee_amount, id_attempts, id_error, id_name, id_verified_at, birth_date, birth_verified FROM users WHERE id = ?"
  ).bind(id).first();
}

// Ce que le site montre au membre lui-même.
export function identityOf(env, r, now = { fee: idFee(env), free_left: 0, base: idFee(env) }) {
  return {
    required: idRequired(env),
    fee: now.fee,
    base_fee: now.base,
    free_left: now.free_left,
    paid_amount: r.id_fee_paid_at ? r.id_fee_amount ?? null : null,
    status: r.id_status || "none",
    verified: r.id_status === "verified",
    fee_paid: !!r.id_fee_paid_at,
    attempts_left: Math.max(0, MAX_ATTEMPTS - (r.id_attempts || 0)),
    error: r.id_error || null,
    name: r.id_status === "verified" ? r.id_name : null,
    verified_at: r.id_verified_at || null,
    birth_needed: !r.birth_date,
    age_verified: !!r.birth_verified,
  };
}

// Pour publier, louer ou accepter une location : majorité déclarée, puis identité vérifiée si elle est exigée.
export function requireVerified(env, user) {
  if (!user.birth_date) fail(403, "birth_needed");
  if (idRequired(env) && user.id_status !== "verified") fail(403, "id_required");
}

export const age = (dob, now = new Date()) => {
  if (!dob || !dob.year) return null;
  let a = now.getUTCFullYear() - dob.year;
  if (now.getUTCMonth() + 1 < dob.month || (now.getUTCMonth() + 1 === dob.month && now.getUTCDate() < dob.day)) a--;
  return a;
};
// "AAAA-MM-JJ" → { year, month, day } si la date existe vraiment.
export function parseBirth(v) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v || ""));
  if (!m) return null;
  const d = { year: +m[1], month: +m[2], day: +m[3] };
  const dt = new Date(Date.UTC(d.year, d.month - 1, d.day));
  if (dt.getUTCFullYear() !== d.year || dt.getUTCMonth() !== d.month - 1 || dt.getUTCDate() !== d.day) return null;
  const a = age(d);
  return a === null || a < 0 || a > 120 ? null : d;
}
const birthStr = (d) => `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
// Contrôle commun à l'inscription et à la déclaration : date valable, 18 ans ou plus, case cochée.
export function checkAdult(b) {
  const d = parseBirth(b.birth_date);
  if (!d) fail(400, "bad_birth");
  if (age(d) < 18) fail(400, "underage");
  if (b.adult !== true && b.adult !== "1" && b.adult !== "on") fail(400, "adult_needed");
  return birthStr(d);
}

// PUT /api/me/birth : les membres inscrits avant l'obligation déclarent leur date de naissance.
export async function setBirth(request, env) {
  const user = await requireUser(request, env);
  const r = await rowOf(env, user.id);
  if (r.birth_verified) fail(400, "birth_locked");
  const birth = checkAdult(await (async () => { try { return await request.json(); } catch { return {}; } })());
  await env.DB.prepare("UPDATE users SET birth_date = ?, adult_certified_at = ? WHERE id = ?").bind(birth, nowIso(), user.id).run();
  return json({ identity: identityOf(env, await rowOf(env, user.id), await feeNow(env)) });
}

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
    // Pas de date lisible sur le document : on ne peut pas confirmer la majorité.
    if (a === null) return set({ id_status: "requires_input", id_error: "no_birth" });
    if (a < 18) return set({ id_status: "refused", id_error: "underage" });
    const name = [out.first_name, out.last_name].filter(Boolean).join(" ").slice(0, 120) || null;
    // La date lue sur la pièce d'identité remplace celle qui avait été déclarée.
    return set({ id_status: "verified", id_name: name, id_verified_at: nowIso(), id_error: null, ...(parseBirth(birthStr(out.dob)) ? { birth_date: birthStr(out.dob), birth_verified: 1 } : {}) });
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
  return json({ identity: identityOf(env, r, await feeNow(env)) });
}

// POST /api/me/identity/pay : page de paiement des frais uniques.
export async function payFee(request, env) {
  if (!stripeOn(env)) fail(400, "payments_off");
  const user = await requireUser(request, env);
  const r = await rowOf(env, user.id);
  if (r.id_status === "verified") fail(400, "already_verified");
  if (r.id_fee_paid_at) return json({ paid: true });
  const fee = (await feeNow(env)).fee;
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
