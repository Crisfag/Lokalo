// Faux Stripe pour les tests locaux : node scripts/stripe-mock.mjs [port]
// Répond aux appels que Lokalo fait à l'API Stripe et garde la trace des appels (GET /_calls).
// À lancer avec : npx wrangler dev --var STRIPE_API_BASE:http://127.0.0.1:12111 --var STRIPE_SECRET_KEY:sk_test_local --var STRIPE_WEBHOOK_SECRET:whsec_local
import http from "node:http";

const PORT = Number(process.argv[2] || 12111);
const calls = [];
const store = { accounts: {}, sessions: {}, intents: {}, customers: {}, setups: {}, balances: {} };
// Cagnotte : solde de chaque compte connecté (les virements arrivent d'abord « en attente » ; POST /_settle/:acct les rend disponibles).
const bal = (a) => (store.balances[a] ||= { available: 0, pending: 0 });
const idem = {};
let n = 0;
const id = (p) => `${p}_mock${(++n).toString(36)}${Date.now().toString(36)}`;

function send(res, status, body) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

http.createServer(async (req, res) => {
  let raw = "";
  for await (const c of req) raw += c;
  const url = new URL(req.url, "http://x");
  const p = Object.fromEntries(new URLSearchParams(raw));
  if (url.pathname === "/_calls") return send(res, 200, calls);
  if (!/^Bearer sk_/.test(req.headers.authorization || "")) return send(res, 401, { error: { message: "No API key" } });
  const acct = req.headers["stripe-account"] || null;
  calls.push({ method: req.method, path: url.pathname, params: p, idem: req.headers["idempotency-key"] || null, account: acct });
  const key = req.headers["idempotency-key"] && `${req.method} ${url.pathname} ${req.headers["idempotency-key"]}`;
  if (key && idem[key]) return send(res, 200, idem[key]);
  const ok = (body) => { if (key) idem[key] = body; calls[calls.length - 1].res = body; send(res, 200, body); };
  const m = url.pathname.split("/").filter(Boolean); // ["v1", ...]

  if (req.method === "POST" && url.pathname === "/v1/accounts") {
    const a = { id: id("acct"), object: "account", email: p.email, country: p.country, payouts_enabled: false, details_submitted: false, capabilities: { transfers: "inactive" } };
    store.accounts[a.id] = a; return ok(a);
  }
  if (url.pathname === "/v1/balance") { const b = bal(acct); return ok({ object: "balance", available: [{ amount: b.available, currency: "eur" }], pending: [{ amount: b.pending, currency: "eur" }] }); }
  if (m[0] === "_settle") { const b = bal(m[1]); b.available += b.pending; b.pending = 0; return ok(b); }
  if (url.pathname === "/v1/payouts") {
    const b = bal(acct); const amount = Number(p.amount);
    if (!acct || amount > b.available) return send(res, 400, { error: { code: "balance_insufficient", message: "Insufficient funds" } });
    b.available -= amount; return ok({ id: id("po"), object: "payout", amount, arrival_date: Math.floor(Date.now() / 1000) + 2 * 86400 });
  }
  if (url.pathname === "/v1/charges" && (p.source || "").startsWith("acct_")) {
    const b = bal(p.source); const amount = Number(p.amount);
    if (amount > b.available) return send(res, 400, { error: { code: "balance_insufficient", message: "Insufficient funds" } });
    b.available -= amount; return ok({ id: id("py"), object: "charge", amount, source: { id: p.source } });
  }
  if (m[1] === "accounts" && m[2] && !m[3] && req.method === "POST") {
    const a = store.accounts[m[2]]; a.settings = { payouts: { schedule: { interval: p["settings[payouts][schedule][interval]"] } } }; return ok(a);
  }
  if (m[1] === "accounts" && m[2] && req.method === "GET") {
    const a = store.accounts[m[2]]; return a ? ok(a) : send(res, 404, { error: { message: "No such account" } });
  }
  // Raccourci de test : POST /v1/accounts/:id/_ready rend le compte actif.
  if (m[1] === "accounts" && m[3] === "_ready") {
    const a = store.accounts[m[2]]; Object.assign(a, { payouts_enabled: true, details_submitted: true, capabilities: { transfers: "active" } }); return ok(a);
  }
  if (m[1] === "accounts" && m[3] === "login_links") return ok({ object: "login_link", url: `https://connect.stripe.test/express/${m[2]}` });
  if (url.pathname === "/v1/account_links") return ok({ object: "account_link", url: `https://connect.stripe.test/setup/${p.account}` });
  if (url.pathname === "/v1/customers") {
    const c = { id: id("cus"), object: "customer", email: p.email }; store.customers[c.id] = c; return ok(c);
  }
  // Mode « setup » : enregistrement d'une carte. Un client dont l'e-mail contient « refus » a une carte qui refuse les blocages.
  if (req.method === "POST" && url.pathname === "/v1/checkout/sessions" && p.mode === "setup") {
    const c = store.customers[p.customer] || {};
    const si = { id: id("seti"), object: "setup_intent", status: "succeeded", payment_method: (c.email || "").includes("refus") ? id("pm_fail") : id("pm"), customer: p.customer };
    store.setups[si.id] = si;
    const s = { id: id("cs"), object: "checkout.session", mode: "setup", status: "open", url: `https://checkout.stripe.test/setup/${n}`, setup_intent: si.id, customer: p.customer, metadata: { booking_id: p["metadata[booking_id]"], kind: p["metadata[kind]"] } };
    store.sessions[s.id] = s; return ok(s);
  }
  if (m[1] === "setup_intents" && m[2]) { const si = store.setups[m[2]]; return si ? ok(si) : send(res, 404, { error: { message: "No such setup_intent" } }); }
  if (req.method === "POST" && url.pathname === "/v1/payment_intents") {
    if ((p.payment_method || "").startsWith("pm_fail")) return send(res, 402, { error: { type: "card_error", code: "card_declined", message: "Your card was declined." } });
    const pi = { id: id("pi"), object: "payment_intent", amount: Number(p.amount), status: p.capture_method === "manual" ? "requires_capture" : "succeeded", latest_charge: id("ch") };
    store.intents[pi.id] = pi; return ok(pi);
  }
  if (m[1] === "payment_intents" && m[3] === "cancel") { const pi = store.intents[m[2]]; pi.status = "canceled"; return ok(pi); }
  if (m[1] === "payment_intents" && m[3] === "capture") { const pi = store.intents[m[2]]; pi.status = "succeeded"; pi.amount_received = Number(p.amount_to_capture || pi.amount); return ok(pi); }
  if (req.method === "POST" && url.pathname === "/v1/checkout/sessions") {
    const pi = { id: id("pi"), object: "payment_intent", amount: Number(p["line_items[0][price_data][unit_amount]"]), latest_charge: id("ch") };
    store.intents[pi.id] = pi;
    const s = { id: id("cs"), object: "checkout.session", status: "open", payment_status: "unpaid", url: `https://checkout.stripe.test/pay/${n}`, payment_intent: pi.id, amount_total: pi.amount, metadata: { booking_id: p["metadata[booking_id]"] }, params: p };
    store.sessions[s.id] = s; return ok(s);
  }
  if (m[1] === "checkout" && m[3] && req.method === "GET") {
    const s = store.sessions[m[3]]; return s ? ok(s) : send(res, 404, { error: { message: "No such session" } });
  }
  if (m[1] === "payment_intents" && m[2]) {
    const pi = store.intents[m[2]]; return pi ? ok(pi) : send(res, 404, { error: { message: "No such payment_intent" } });
  }
  if (url.pathname === "/v1/refunds") return ok({ id: id("re"), object: "refund", payment_intent: p.payment_intent, status: "succeeded" });
  if (url.pathname === "/v1/transfers") {
    // Remboursement dans la cagnotte : disponible tout de suite ; gain de location : en attente.
    const b = bal(p.destination);
    if (p["metadata[kind]"] === "refund") b.available += Number(p.amount); else b.pending += Number(p.amount);
  }
  if (url.pathname === "/v1/transfers") return ok({ id: id("tr"), object: "transfer", amount: Number(p.amount), destination: p.destination, source_transaction: p.source_transaction });
  send(res, 404, { error: { message: `Unknown route ${req.method} ${url.pathname}` } });
}).listen(PORT, "127.0.0.1", () => console.log(`Faux Stripe sur http://127.0.0.1:${PORT}`));
