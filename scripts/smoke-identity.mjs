// Test de la vérification d'identité, contre un serveur local lancé avec --var ID_VERIFY:1
// (voir README) : node scripts/smoke-identity.mjs [http://127.0.0.1:8788]
import { createHmac } from "node:crypto";
import { execSync } from "node:child_process";
const BASE = process.argv[2] || "http://127.0.0.1:8788";
const MOCK = process.env.STRIPE_MOCK || "http://127.0.0.1:12111";
const WHSEC = process.env.STRIPE_WEBHOOK_SECRET || "whsec_local";
let ok = 0;
const check = (cond, label) => { if (!cond) { console.error("ÉCHEC :", label); process.exit(1); } ok++; console.log("✓", label); };
function client() {
  let cookie = "";
  return async (path, { method = "GET", json } = {}) => {
    const headers = { cookie };
    if (json !== undefined) headers["content-type"] = "application/json";
    const r = await fetch(BASE + path, { method, headers, body: json !== undefined ? JSON.stringify(json) : undefined });
    const sc = r.headers.get("set-cookie"); if (sc) cookie = sc.split(";")[0];
    return { status: r.status, data: await r.json().catch(() => null) };
  };
}
const hook = async (type, object) => {
  const body = JSON.stringify({ id: "evt_" + Math.random().toString(36).slice(2), type, data: { object } });
  const ts = Math.floor(Date.now() / 1000);
  const sig = createHmac("sha256", WHSEC).update(`${ts}.${body}`).digest("hex");
  return fetch(BASE + "/api/stripe/webhook", { method: "POST", headers: { "content-type": "application/json", "stripe-signature": `t=${ts},v1=${sig}` }, body });
};
const mock = async (path, form) => (await fetch(MOCK + path, { method: form ? "POST" : "GET", headers: { authorization: "Bearer sk_test_local", "content-type": "application/x-www-form-urlencoded" }, body: form ? new URLSearchParams(form) : undefined })).json();
const calls = async (path) => (await (await fetch(MOCK + "/_calls")).json()).filter((c) => c.path === path);
const tz = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels" }).format(new Date());
const add = (d, n) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const stamp = Date.now().toString(36);

const owner = client(), renter = client(), kid = client();
await owner("/api/auth/signup", { method: "POST", json: { birth_date: "1990-05-12", adult: true, email: `own.${stamp}@exemple.be`, password: "motdepasse1", name: "Olivia Owner", city: "Liège", postal_code: "4000" } });
await renter("/api/auth/signup", { method: "POST", json: { birth_date: "1990-05-12", adult: true, email: `ren.${stamp}@exemple.be`, password: "motdepasse1", name: "Rémi Renter", city: "Liège", postal_code: "4000" } });
const ITEM = { title: "Échelle télescopique", category: "diy", price_day: 5, deposit: 0, city: "Liège", postal_code: "4000" };
check((await owner("/api/items", { method: "POST", json: ITEM })).data.error === "id_required", "publier une annonce : vérification exigée");
// Raccourci de test : la propriétaire est marquée vérifiée directement dans la base locale (le parcours complet est testé plus bas avec le locataire).
execSync(`npx wrangler d1 execute DB --local --command "UPDATE users SET id_status='verified' WHERE email='own.${stamp}@exemple.be'"`, { stdio: "pipe" });
const it = (await owner("/api/items", { method: "POST", json: ITEM })).data;
check(!!it.id, "annonce publiée une fois vérifiée");
const start = add(tz(), 3), end = add(tz(), 4);

const me0 = (await renter("/api/me")).data;
check(me0.identity && me0.identity.required === true && me0.identity.fee === 199 && me0.identity.status === "none", "vérification exigée, frais uniques de 1,99 €");
const r1 = await renter("/api/bookings", { method: "POST", json: { item_id: it.id, start_day: start, end_day: end } });
check(r1.status === 403 && r1.data.error === "id_required", "réservation refusée sans vérification");
const cart = await renter("/api/bookings/batch", { method: "POST", json: { lines: [{ item_id: it.id, start_day: start, end_day: end }] } });
check(cart.data.results[0].error === "id_required", "panier refusé sans vérification");
check((await renter("/api/me/identity/start", { method: "POST" })).data.error === "id_fee_due", "vérification impossible avant les frais");

// Frais uniques : page de paiement Stripe.
const p1 = await renter("/api/me/identity/pay", { method: "POST" });
check(p1.status === 200 && /checkout\.stripe\.test/.test(p1.data.url), "page de paiement des frais");
const cs = (await calls("/v1/checkout/sessions")).at(-1);
check(cs.params["line_items[0][price_data][unit_amount]"] === "199" && cs.params["metadata[kind]"] === "idfee", "1,99 € facturés une fois, au locataire");
check((await renter("/api/me/identity/pay", { method: "POST" })).data.url === p1.data.url, "page de paiement réutilisée");
check((await hook("checkout.session.completed", { ...cs.res, payment_status: "paid", status: "complete", amount_total: 199 })).status === 200, "webhook frais payés");
let id = (await renter("/api/me/identity")).data.identity;
check(id.fee_paid && id.status === "paid", "frais enregistrés");
check((await renter("/api/me/identity/pay", { method: "POST" })).data.paid === true, "pas de second paiement");

// Premier essai raté : on peut recommencer sans repayer.
const s1 = await renter("/api/me/identity/start", { method: "POST" });
check(s1.status === 200 && /verify\.stripe\.test/.test(s1.data.url), "vérification Stripe Identity ouverte");
const vs1 = (await calls("/v1/identity/verification_sessions")).at(-1);
check(vs1.params.type === "document" && vs1.params["options[document][require_matching_selfie]"] === "true" && vs1.params["options[document][require_live_capture]"] === "true", "carte recto/verso + selfie en direct exigés");
check((await renter("/api/me/identity/start", { method: "POST" })).data.url === s1.data.url, "session pas encore commencée réutilisée");
const f = await mock(`/_identity/${vs1.res.id}`, { result: "fail" });
await hook("identity.verification_session.requires_input", f);
id = (await renter("/api/me/identity")).data.identity;
check(id.status === "requires_input" && id.error === "selfie_face_mismatch" && id.attempts_left === 2, "essai raté : à refaire, 2 essais restants");
const s2 = await renter("/api/me/identity/start", { method: "POST" });
check(s2.status === 200 && s2.data.url !== s1.data.url, "nouvel essai sans repayer");
const vs2 = (await calls("/v1/identity/verification_sessions")).at(-1);
check((await calls(`/v1/identity/verification_sessions/${vs1.res.id}/cancel`)).length === 1, "ancienne session annulée");

// Réussite, lue au retour de Stripe (sans webhook).
await mock(`/_identity/${vs2.res.id}`, { result: "verified", first_name: "Rémi", last_name: "Renard", dob_year: "1992" });
id = (await renter("/api/me/identity?sync=1")).data.identity;
check(id.verified && id.name === "Rémi Renard", "vérifié au retour de Stripe, nom vérifié enregistré");
check((await renter("/api/me")).data.identity.verified === true, "badge dans le profil");
check((await renter("/api/me/identity/pay", { method: "POST" })).data.error === "already_verified", "déjà vérifié : rien à repayer");
const r2 = await renter("/api/bookings", { method: "POST", json: { item_id: it.id, start_day: start, end_day: end } });
check(r2.status === 201, "réservation acceptée une fois vérifié");
const bid = r2.data.id;
check((await owner(`/api/users/${(await renter("/api/me")).data.user.id}`)).data.user.verified === true, "badge visible sur le profil public");
let bk = (await owner(`/api/bookings/${bid}`)).data;
check(bk.other.verified === true && bk.other.verified_name === null, "propriétaire : badge, nom vérifié caché avant confirmation");
await owner(`/api/bookings/${bid}/action`, { method: "POST", json: { action: "accept" } });
bk = (await owner(`/api/bookings/${bid}`)).data;
check(bk.other.verified_name === "Rémi Renard", "propriétaire : nom vérifié après confirmation");
check((await renter(`/api/bookings/${bid}`)).data.other.verified_name === null, "le locataire ne voit pas de nom vérifié");

// Moins de 18 ans : refusé.
await kid("/api/auth/signup", { method: "POST", json: { birth_date: "1990-05-12", adult: true, email: `kid.${stamp}@exemple.be`, password: "motdepasse1", name: "Kim Kid", city: "Liège", postal_code: "4000" } });
await kid("/api/me/identity/pay", { method: "POST" });
const cs2 = (await calls("/v1/checkout/sessions")).at(-1);
await hook("checkout.session.completed", { ...cs2.res, payment_status: "paid", status: "complete", amount_total: 199 });
await kid("/api/me/identity/start", { method: "POST" });
const vs3 = (await calls("/v1/identity/verification_sessions")).at(-1);
const v3 = await mock(`/_identity/${vs3.res.id}`, { result: "verified", dob_year: String(new Date().getFullYear() - 16) });
await hook("identity.verification_session.verified", v3);
id = (await kid("/api/me/identity")).data.identity;
check(id.status === "refused" && id.error === "underage" && !id.verified, "moins de 18 ans refusé");
check((await kid("/api/me/identity/start", { method: "POST" })).data.error === "id_refused", "plus d'essai après un refus");

console.log(`\n${ok} vérifications réussies.`);
