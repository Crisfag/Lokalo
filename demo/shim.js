// Démo de Yuniid dans le navigateur : le vrai code du serveur (worker) tourne ici,
// sur une base SQLite (sql.js) gardée dans ce navigateur. Les paiements Stripe sont simulés.
// Construit par demo/build.mjs, qui fournit YUNIID_DEMO (migrations, version) et __yuniidWorker.
(() => {
"use strict";
const ORIGIN = "https://yuniid.demo";
const STRIPE = "https://stripe.demo";
const WHSEC = "whsec_demo";
const ENV_VARS = { FEE_PERCENT: "7", ID_VERIFY: "1", ID_FEE: "199", PUBLIC_ORIGIN: "", EMAIL_FROM: "", STRIPE_SECRET_KEY: "sk_demo", STRIPE_WEBHOOK_SECRET: WHSEC, STRIPE_API_BASE: STRIPE };
const realFetch = window.fetch.bind(window);
const enc = new TextEncoder(), dec = new TextDecoder();

// ---------- Stockage local (IndexedDB, sinon rien : la démo repart à zéro) ----------
const idb = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    try {
      const r = indexedDB.open("yuniid-demo", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("kv");
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    } catch (e) { rej(e); }
  }));
  const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction("kv", mode); const out = fn(t.objectStore("kv")); t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error); }); };
  return {
    get: (k) => tx("readonly", (s) => s.get(k)).catch(() => undefined),
    set: (k, v) => tx("readwrite", (s) => s.put(v, k)).catch(() => {}),
    del: (k) => tx("readwrite", (s) => s.delete(k)).catch(() => {}),
    clear: () => tx("readwrite", (s) => s.clear()).catch(() => {}),
    keys: () => tx("readonly", (s) => s.getAllKeys()).catch(() => []),
  };
})();

// ---------- Objets Request / Response / Headers pour le worker ----------
// Les navigateurs effacent « cookie » et « set-cookie » des vrais objets : on garde les nôtres.
class DHeaders {
  constructor(init) {
    this.m = new Map();
    if (!init) return;
    if (init instanceof DHeaders || (typeof Headers !== "undefined" && init instanceof Headers)) init.forEach((v, k) => this.set(k, v));
    else if (Array.isArray(init)) init.forEach(([k, v]) => this.set(k, v));
    else Object.entries(init).forEach(([k, v]) => this.set(k, v));
  }
  get(k) { const v = this.m.get(String(k).toLowerCase()); return v === undefined ? null : v; }
  set(k, v) { this.m.set(String(k).toLowerCase(), String(v)); }
  append(k, v) { const c = this.get(k); this.set(k, c ? c + ", " + v : v); }
  has(k) { return this.m.has(String(k).toLowerCase()); }
  delete(k) { this.m.delete(String(k).toLowerCase()); }
  forEach(fn) { this.m.forEach((v, k) => fn(v, k, this)); }
  entries() { return this.m.entries(); }
  [Symbol.iterator]() { return this.m.entries(); }
}
const toBytes = (b) => b == null ? null : typeof b === "string" ? enc.encode(b) : b instanceof Uint8Array ? b : b instanceof ArrayBuffer ? new Uint8Array(b) : enc.encode(String(b));
class DBody {
  async arrayBuffer() { const b = toBytes(this._body); return b ? b.slice().buffer : new ArrayBuffer(0); }
  async text() { return this._body == null ? "" : typeof this._body === "string" ? this._body : dec.decode(toBytes(this._body)); }
  async json() { return JSON.parse(await this.text()); }
}
class DResponse extends DBody {
  constructor(body = null, init = {}) {
    super();
    this._body = body instanceof DResponse ? body._body : body;
    this.status = init.status || 200;
    this.headers = new DHeaders(init.headers);
  }
  get ok() { return this.status >= 200 && this.status < 300; }
  get body() { return this._body; }
  static redirect(url, status = 302) { return new DResponse(null, { status, headers: { location: url } }); }
  static json(data, init = {}) { return new DResponse(JSON.stringify(data), { ...init, headers: { "content-type": "application/json", ...(init.headers || {}) } }); }
}
class DRequest extends DBody {
  constructor(url, init = {}) { super(); this.url = url; this.method = (init.method || "GET").toUpperCase(); this.headers = new DHeaders(init.headers); this._body = init.body ?? null; }
}

// ---------- D1 (base de données) sur sql.js ----------
let SQL = null, sdb = null;
const norm = (v) => v === undefined ? null : typeof v === "boolean" ? (v ? 1 : 0) : v;
function rows(sql, params) {
  const st = sdb.prepare(sql);
  try { if (params.length) st.bind(params); const out = []; while (st.step()) out.push(st.getAsObject()); return out; }
  finally { st.free(); }
}
function runSync(sql, params) { sdb.run(sql, params.length ? params : undefined); return { success: true, meta: { changes: sdb.getRowsModified() } }; }
const isRead = (sql) => /^\s*(select|with)\b/i.test(sql);
class Stmt {
  constructor(sql, params = []) { this.sql = sql; this.params = params; }
  bind(...a) { return new Stmt(this.sql, a.map(norm)); }
  async all() { const r = rows(this.sql, this.params); return { results: r, success: true, meta: {} }; }
  async first(col) { const r = rows(this.sql, this.params)[0]; return r ? (col ? r[col] : r) : null; }
  async run() { const r = runSync(this.sql, this.params); dirty(); return r; }
  async raw() { return rows(this.sql, this.params).map((o) => Object.values(o)); }
}
const D1 = {
  prepare: (sql) => new Stmt(sql),
  async batch(list) {
    sdb.run("BEGIN");
    try {
      const out = list.map((s) => isRead(s.sql) ? { results: rows(s.sql, s.params), success: true, meta: {} } : runSync(s.sql, s.params));
      sdb.run("COMMIT"); dirty(); return out;
    } catch (e) { try { sdb.run("ROLLBACK"); } catch {} throw e; }
  },
  async exec(sql) { sdb.exec(sql); dirty(); return { count: 1 }; },
};

// ---------- R2 (photos) en mémoire, sauvegardé dans IndexedDB ----------
const photos = new Map(), blobUrls = new Map();
const R2 = {
  async put(key, buf, opts = {}) {
    const bytes = new Uint8Array(buf instanceof ArrayBuffer ? buf : buf.buffer ? buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) : buf);
    const o = { bytes, type: (opts.httpMetadata && opts.httpMetadata.contentType) || "image/jpeg", meta: opts.customMetadata || {} };
    photos.set(key, o); idb.set("r2:" + key, o); return {};
  },
  async get(key) { const o = photos.get(key); return o ? { body: o.bytes, httpMetadata: { contentType: o.type }, httpEtag: '"demo"' } : null; },
  async head(key) { const o = photos.get(key); return o ? { key, size: o.bytes.byteLength, httpMetadata: { contentType: o.type }, customMetadata: o.meta || {} } : null; },
  async list({ prefix = "", limit = 1000 } = {}) { return { objects: [...photos.keys()].filter((k) => k.startsWith(prefix)).slice(0, limit).map((key) => ({ key })), truncated: false }; },
  async delete(key) { photos.delete(key); const u = blobUrls.get(key); if (u) URL.revokeObjectURL(u); blobUrls.delete(key); idb.del("r2:" + key); },
};
window.__demoPhoto = (key) => {
  if (blobUrls.has(key)) return blobUrls.get(key);
  const o = photos.get(key);
  if (!o) return "data:image/gif;base64,R0lGODlhAQABAAAAACw=";
  const u = URL.createObjectURL(new Blob([o.bytes], { type: o.type })); blobUrls.set(key, u); return u;
};

// ---------- Faux Stripe ----------
let ST = { n: 0, accounts: {}, links: {}, sessions: {}, intents: {}, customers: {}, setups: {}, transfers: [], payouts: [], balances: {}, idem: {} };
// Cagnotte : solde de chaque compte (dans la démo, les gains sont disponibles tout de suite).
const bal = (a) => ((ST.balances ||= {})[a] ||= { available: 0, pending: 0 });
const sid = (p) => `${p}_demo${(++ST.n).toString(36)}${Math.random().toString(36).slice(2, 7)}`;
// Comptes « contrôlés » par Yuniid : identité + IBAN saisis dans le site.
// Un nom de famille contenant « doc » simule la demande d'une pièce d'identité.
function applyAccount(a, p) {
  const ind = (a.individual ||= { verification: { document: {} } });
  for (const [k, v] of Object.entries(p)) {
    const f = /^individual\[(\w+)\](?:\[(\w+)\])?(?:\[(\w+)\])?$/.exec(k);
    if (!f) continue;
    if (f[1] === "verification" && f[3]) ind.verification.document[f[3]] = v;
    else if (f[2]) (ind[f[1]] ||= {})[f[2]] = v;
    else ind[f[1]] = v;
  }
  if (p["external_account[account_number]"]) addBank(a, p["external_account[account_number]"]);
  if (p["settings[payouts][schedule][interval]"]) a.settings = { payouts: { schedule: { interval: p["settings[payouts][schedule][interval]"] } } };
  refreshAcct(a);
}
function addBank(a, iban) {
  a.external_accounts ||= { object: "list", data: [] };
  a.external_accounts.data.push({ id: sid("ba"), object: "bank_account", last4: iban.slice(-4), country: iban.slice(0, 2), currency: "eur" });
}
function refreshAcct(a) {
  const ind = a.individual || {}, due = [];
  if (!ind.first_name || !ind.last_name) due.push("individual.first_name");
  if (!ind.dob || !ind.dob.year) due.push("individual.dob.day");
  if (!ind.address || !ind.address.line1) due.push("individual.address.line1");
  if (!a.external_accounts || !a.external_accounts.data.length) due.push("external_account");
  if (/doc/i.test(ind.last_name || "") && !(ind.verification && ind.verification.document.front)) due.push("individual.verification.document");
  a.requirements = { currently_due: due, past_due: [], eventually_due: due };
  const ready = !due.length;
  Object.assign(a, { payouts_enabled: ready, details_submitted: ready, capabilities: { transfers: ready ? "active" : "inactive" } });
}
function stripeApi(method, path, p, idemKey, acct) {
  const key = idemKey && `${method} ${path} ${idemKey}`;
  if (key && ST.idem[key]) return [200, ST.idem[key]];
  const ok = (b) => { if (key) ST.idem[key] = b; dirty(); return [200, b]; };
  const nf = (what) => [404, { error: { message: `No such ${what}` } }];
  const m = path.split("/").filter(Boolean);
  if (method === "POST" && path === "/v1/accounts") { const a = { id: sid("acct"), object: "account", email: p.email, payouts_enabled: false, details_submitted: false, capabilities: { transfers: "inactive" } }; applyAccount(a, p); ST.accounts[a.id] = a; return ok(a); }
  if (path === "/v1/files") return ok({ id: sid("file"), object: "file", purpose: "identity_document" });
  if (path === "/v1/balance") { const b = bal(acct); return ok({ object: "balance", available: [{ amount: b.available, currency: "eur" }], pending: [{ amount: b.pending, currency: "eur" }] }); }
  if (path === "/v1/payouts") {
    const b = bal(acct), amount = Number(p.amount);
    if (!acct || amount > b.available) return [400, { error: { code: "balance_insufficient", message: "Insufficient funds" } }];
    b.available -= amount; const po = { id: sid("po"), object: "payout", amount, account: acct, created: Date.now(), arrival_date: Math.floor(Date.now() / 1000) + 2 * 86400 };
    (ST.payouts ||= []).push(po); return ok(po);
  }
  if (path === "/v1/charges" && (p.source || "").startsWith("acct_")) {
    const b = bal(p.source), amount = Number(p.amount);
    if (amount > b.available) return [400, { error: { code: "balance_insufficient", message: "Insufficient funds" } }];
    b.available -= amount; return ok({ id: sid("py"), object: "charge", amount, source: { id: p.source } });
  }
  if (method === "POST" && m[1] === "accounts" && m[2] && !m[3]) { const a = ST.accounts[m[2]]; if (!a) return nf("account"); applyAccount(a, p); return ok(a); }
  if (m[1] === "accounts" && m[3] === "external_accounts") {
    const a = ST.accounts[m[2]]; if (!a) return nf("account");
    if (method === "POST") { addBank(a, p["external_account[account_number]"]); refreshAcct(a); return ok(a.external_accounts.data.at(-1)); }
    a.external_accounts.data = a.external_accounts.data.filter((b) => b.id !== m[4]); refreshAcct(a); return ok({ id: m[4], deleted: true });
  }
  if (m[1] === "accounts" && m[3] === "login_links") return ok({ object: "login_link", url: `#/demo-stripe/virements/${m[2]}` });
  if (m[1] === "accounts" && m[2]) return ST.accounts[m[2]] ? ok(ST.accounts[m[2]]) : nf("account");
  if (path === "/v1/account_links") { ST.links[p.account] = p.return_url; return ok({ object: "account_link", url: `#/demo-stripe/inscription/${p.account}` }); }
  if (path === "/v1/customers") { const c = { id: sid("cus"), object: "customer", email: p.email }; ST.customers[c.id] = c; return ok(c); }
  if (method === "POST" && path === "/v1/checkout/sessions") {
    const s = { id: sid("cs"), object: "checkout.session", mode: p.mode, status: "open", payment_status: "unpaid", metadata: { booking_id: p["metadata[booking_id]"], kind: p["metadata[kind]"], user_id: p["metadata[user_id]"] }, success_url: p.success_url, cancel_url: p.cancel_url, customer: p.customer };
    if (p.mode === "setup") s.payment_status = "no_payment_required";
    else {
      const pi = { id: sid("pi"), object: "payment_intent", amount: Number(p["line_items[0][price_data][unit_amount]"]), status: "requires_payment_method", latest_charge: sid("ch") };
      ST.intents[pi.id] = pi; s.payment_intent = pi.id; s.amount_total = pi.amount; s.name = p["line_items[0][price_data][product_data][name]"];
    }
    s.url = `#/demo-stripe/paiement/${s.id}`; ST.sessions[s.id] = s; return ok(s);
  }
  // Stripe Identity (vérification simulée).
  if (method === "POST" && path === "/v1/identity/verification_sessions") {
    const vs = { id: sid("vs"), object: "identity.verification_session", status: "requires_input", last_error: null, metadata: { user_id: p["metadata[user_id]"] }, return_url: p.return_url };
    vs.url = `#/demo-stripe/identite/${vs.id}`; (ST.identity ||= {})[vs.id] = vs; return ok(vs);
  }
  if (m[1] === "identity" && m[3]) {
    const vs = (ST.identity || {})[m[3]]; if (!vs) return nf("verification session");
    if (m[4] === "cancel") { vs.status = "canceled"; return ok(vs); }
    const out = { ...vs }; if (p["expand[0]"] === "verified_outputs") out.verified_outputs = vs._outputs || null; delete out._outputs; return ok(out);
  }
  if (m[1] === "checkout" && m[3]) return ST.sessions[m[3]] ? ok(ST.sessions[m[3]]) : nf("session");
  if (m[1] === "setup_intents" && m[2]) return ST.setups[m[2]] ? ok(ST.setups[m[2]]) : nf("setup_intent");
  if (method === "POST" && path === "/v1/payment_intents") {
    if ((p.payment_method || "").startsWith("pm_fail")) return [402, { error: { type: "card_error", code: "card_declined", message: "Your card was declined." } }];
    const pi = { id: sid("pi"), object: "payment_intent", amount: Number(p.amount), status: p.capture_method === "manual" ? "requires_capture" : "succeeded", latest_charge: sid("ch") };
    ST.intents[pi.id] = pi; return ok(pi);
  }
  if (m[1] === "payment_intents" && m[3] === "cancel") { const pi = ST.intents[m[2]]; if (!pi) return nf("payment_intent"); pi.status = "canceled"; return ok(pi); }
  if (m[1] === "payment_intents" && m[3] === "capture") { const pi = ST.intents[m[2]]; if (!pi) return nf("payment_intent"); pi.status = "succeeded"; pi.amount_received = Number(p.amount_to_capture || pi.amount); return ok(pi); }
  if (m[1] === "payment_intents" && m[2]) return ST.intents[m[2]] ? ok(ST.intents[m[2]]) : nf("payment_intent");
  if (path === "/v1/refunds") return ok({ id: sid("re"), object: "refund", payment_intent: p.payment_intent, status: "succeeded" });
  if (path === "/v1/transfers") { const t = { id: sid("tr"), object: "transfer", amount: Number(p.amount), destination: p.destination, kind: p["metadata[kind]"] || "rental", created: Date.now() }; ST.transfers.push(t); bal(p.destination).available += t.amount; return ok(t); }
  return [404, { error: { message: `Unknown route ${method} ${path}` } }];
}
async function hmacHex(secret, msg) {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg)))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function webhook(type, object) {
  const body = JSON.stringify({ id: sid("evt"), type, data: { object } });
  const ts = Math.floor(Date.now() / 1000);
  return worker(new DRequest(ORIGIN + "/api/stripe/webhook", { method: "POST", headers: { "stripe-signature": `t=${ts},v1=${await hmacHex(WHSEC, ts + "." + body)}` }, body }));
}
// Suit une adresse de retour Stripe (/stripe/retour?...) et renvoie la page du site (#/...).
async function backTo(url) {
  const r = await worker(new DRequest(url));
  const loc = r.headers.get("location") || "";
  return loc.includes("#") ? "#" + loc.split("#")[1] : "#/";
}

// ---------- Le worker ----------
const ctx = { waitUntil: (p) => Promise.resolve(p).catch((e) => console.error(e)), passThroughOnException() {} };
const env = { ...ENV_VARS, DB: D1, PHOTOS: R2, ASSETS: { fetch: async () => new DResponse("", { status: 404 }) } };
const worker = (req) => __yuniidWorker.default.fetch(req, env, ctx);

// Cookie de session du visiteur
const jar = {
  get() { try { return localStorage.getItem("lk_demo_session") || ""; } catch { return this.v || ""; } },
  set(v) { this.v = v; try { v ? localStorage.setItem("lk_demo_session", v) : localStorage.removeItem("lk_demo_session"); } catch {} },
};
function keepCookie(res, store) {
  const sc = res.headers.get("set-cookie");
  if (!sc) return;
  const m = sc.match(/lk_session=([^;]*)/);
  store.set(m && !/Max-Age=0\b/.test(sc) && m[1] ? m[1] : "");
}

// Interception des appels du site
window.fetch = async (input, init = {}) => {
  const raw = typeof input === "string" ? input : input.url;
  const url = new URL(raw, ORIGIN + "/");
  if (url.origin === STRIPE) {
    const body = typeof init.body === "string" ? Object.fromEntries(new URLSearchParams(init.body)) : init.body ? {} : Object.fromEntries(url.searchParams);
    const h = new Headers(init.headers || {});
    const [status, data] = stripeApi((init.method || "GET").toUpperCase(), url.pathname, body, h.get("idempotency-key"), h.get("stripe-account"));
    return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });
  }
  const local = url.origin === ORIGIN || (typeof raw === "string" && raw.startsWith("/"));
  if (!local || !/^\/(api|photos|stripe)\//.test(url.pathname)) return realFetch(input, init);
  await ready;
  const headers = {};
  new Headers(init.headers || {}).forEach((v, k) => { headers[k] = v; });
  const c = jar.get(); if (c) headers.cookie = "lk_session=" + c;
  let body = init.body ?? null;
  if (body && typeof body !== "string") body = new Uint8Array(await new Response(body).arrayBuffer());
  const res = await worker(new DRequest(ORIGIN + url.pathname + url.search, { method: init.method || "GET", headers, body }));
  keepCookie(res, jar);
  if ((init.method || "GET").toUpperCase() !== "GET" || url.pathname.startsWith("/api/bookings")) dirty();
  const out = new Headers(); const ct = res.headers.get("content-type"); if (ct) out.set("content-type", ct);
  const b = res._body;
  return new Response(res.status === 204 || res.status === 304 ? null : (b == null ? "" : b), { status: res.status >= 300 && res.status < 400 ? 200 : res.status, headers: out });
};

// ---------- Sauvegarde ----------
let saveT = null;
function dirty() { clearTimeout(saveT); saveT = setTimeout(save, 500); }
async function save() { if (!sdb) return; await idb.set("db", sdb.export()); await idb.set("stripe", JSON.stringify(ST)); }

// ---------- Démarrage ----------
const VERSION = YUNIID_DEMO.version;
async function boot() {
  SQL = await initSqlJs({});
  const [saved, ver] = await Promise.all([idb.get("db"), idb.get("version")]);
  if (saved && ver === VERSION) {
    sdb = new SQL.Database(saved);
    try { ST = JSON.parse((await idb.get("stripe")) || "null") || ST; } catch {}
    for (const k of await idb.keys()) if (String(k).startsWith("r2:")) photos.set(String(k).slice(3), await idb.get(k));
    return;
  }
  await idb.clear(); jar.set("");
  sdb = new SQL.Database();
  for (const m of YUNIID_DEMO.migrations) sdb.exec(m);
  await seed();
  await idb.set("version", VERSION);
  await save();
}

// ---------- Données de démonstration ----------
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels" }).format(new Date());
const add = (d, n) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
function client() {
  const store = { v: "", get() { return this.v; }, set(v) { this.v = v; } };
  return async (path, opts = {}) => {
    const headers = {}; if (store.v) headers.cookie = "lk_session=" + store.v;
    let body = null;
    if (opts.json !== undefined) { headers["content-type"] = "application/json"; body = JSON.stringify(opts.json); }
    if (opts.raw) { headers["content-type"] = opts.type; body = opts.raw; }
    const r = await worker(new DRequest(ORIGIN + path, { method: opts.method || (body ? "POST" : "GET"), headers, body }));
    keepCookie(r, store);
    return r._body ? JSON.parse(typeof r._body === "string" ? r._body : dec.decode(r._body)) : {};
  };
}
const PW = "demo1234";
async function seed() {
  const T = today();
  const people = {
    anne: { email: "anne@demo.yuniid.be", name: "Anne Dubois", city: "Namur", postal_code: "5000", phone: "0470 12 34 56", bio: "Jardinière du dimanche, je prête volontiers ce qui dort dans mon garage.", lang: "fr", online: true, iban: "BE43068999999501" },
    bert: { email: "bert@demo.yuniid.be", name: "Bert Peeters", city: "Gent", postal_code: "9000", phone: "0486 22 11 00", bio: "Klusser in hart en nieren.", lang: "nl" },
    chloe: { email: "chloe@demo.yuniid.be", name: "Chloé Martin", city: "Ixelles", postal_code: "1050", phone: "0477 55 66 77", bio: "Photographe le week-end, maman en semaine.", lang: "fr", online: true, iban: "BE68539007547034" },
    dina: { email: "dina@demo.yuniid.be", name: "Dina Lambert", city: "Liège", postal_code: "4000", phone: "0499 11 22 33", bio: "Bricoleuse, tout mon outillage est entretenu.", lang: "fr", online: true, iban: "BE71096123456769" },
    eric: { email: "eric@demo.yuniid.be", name: "Éric Renard", city: "Liège", postal_code: "4020", phone: "0468 40 50 60", bio: "", lang: "fr", online: true, iban: "BE62510007547061" },
    sofie: { email: "sofie@demo.yuniid.be", name: "Sofie Janssens", city: "Antwerpen", postal_code: "2000", phone: "0472 98 76 54", bio: "Altijd op avontuur.", lang: "nl" },
    marc: { email: "marc@demo.yuniid.be", name: "Marc Lefèvre", city: "Charleroi", postal_code: "6000", phone: "0495 30 20 10", bio: "", lang: "fr" },
  };
  const C = {};
  for (const [k, u] of Object.entries(people)) {
    C[k] = client();
    await C[k]("/api/auth/signup", { json: { birth_date: "1990-05-12", adult: true, email: u.email, password: PW, name: u.name, city: u.city, postal_code: u.postal_code, lang: u.lang } });
    await C[k]("/api/me", { method: "PUT", json: { name: u.name, city: u.city, postal_code: u.postal_code, phone: u.phone, bio: u.bio, lang: u.lang } });
    if (u.online) {
      const [first, ...last] = u.name.split(" ");
      await C[k]("/api/me/payouts", { json: { first_name: first, last_name: last.join(" "), dob: "1986-05-14", line1: "Rue de la Station 8", postal_code: u.postal_code, city: u.city, phone: u.phone, iban: u.iban, accept: true } });
    }
  }
  // Les membres de la démo ont déjà leur badge « Membre vérifié » ; un nouveau compte passe par la vérification simulée.
  { const now = new Date().toISOString(); sdb.run("UPDATE users SET id_status = 'verified', id_name = name, id_verified_at = ?, id_fee_paid_at = ?, id_fee_amount = 199", [now, now]); }
  const items = [
    ["anne", "haie", { title: "Taille-haie électrique Bosch 60 cm", category: "garden", price_day: 8, deposit: 50, city: "Namur", postal_code: "5000", description: "Lame de 60 cm, rallonge de 20 m fournie.\nIdéal pour des haies jusqu'à 2 m.", last_minute: true, auto_promo: 20 }],
    ["anne", "karcher", { title: "Nettoyeur haute pression Kärcher K5", category: "cleaning", price_day: 15, deposit: 80, city: "Namur", postal_code: "5000", description: "Avec lance rotative et brosse pour terrasse.", last_minute: true, deposit_hold: true }],
    ["anne", "tonnelle", { title: "Tonnelle pliante 3 × 6 m", category: "party", price_day: 25, deposit: 100, city: "Jambes", postal_code: "5100", description: "Montage à deux en 10 minutes. Parois latérales incluses.", min_days: 2, instant_book: true, discount_3d: 10 }, "balloons"],
    ["anne", "echelle", { title: "Échelle télescopique 3,8 m", category: "diy", price_day: 0, deposit: 20, city: "Namur", postal_code: "5000", description: "Prêtée gratuitement, entre voisins." }],
    ["bert", "boor", { title: "Boormachine Makita met klopfunctie", category: "diy", price_day: 6, deposit: 30, city: "Gent", postal_code: "9000", description: "Met boren voor hout, metaal en beton.", last_minute: true }, "drill"],
    ["bert", "aanhang", { title: "Aanhangwagen 750 kg", category: "moving", price_day: 30, deposit: 150, city: "Gent", postal_code: "9050", description: "Geremd, met dekzeil. Rijbewijs B volstaat." }],
    ["bert", "verti", { title: "Verticuteermachine", category: "garden", price_day: 12, deposit: 40, city: "Aalst", postal_code: "9300", auto_promo: 15 }, "garden"],
    ["chloe", "canon", { title: "Appareil photo Canon EOS + objectif 50 mm", category: "photo", price_day: 22, deposit: 300, city: "Ixelles", postal_code: "1050", description: "Deux batteries, carte 64 Go, sac de transport.", deposit_hold: true, discount_7d: 20 }],
    ["chloe", "raclette", { title: "Appareil à raclette 8 personnes", category: "party", price_day: 7, deposit: 20, city: "Ixelles", postal_code: "1050", instant_book: true, last_minute: true }],
    ["chloe", "poussette", { title: "Poussette tout-terrain", category: "kids", price_day: 9, deposit: 40, city: "Etterbeek", postal_code: "1040" }],
    ["dina", "perfo", { title: "Perforateur Hilti", category: "diy", price_day: 15, deposit: 50, city: "Liège", postal_code: "4000", description: "Coffret de mèches SDS inclus.", instant_book: true, last_minute: true, deposit_hold: true }, "bits"],
    ["dina", "scie", { title: "Scie sauteuse Bosch", category: "diy", price_day: 10, deposit: 30, city: "Liège", postal_code: "4000", instant_book: true }],
    ["dina", "diable", { title: "Diable de déménagement", category: "moving", price_day: 5, deposit: 20, city: "Liège", postal_code: "4000", last_minute: true }],
    ["sofie", "tent", { title: "Tente familiale 6 places", category: "camping", price_day: 18, deposit: 60, city: "Antwerpen", postal_code: "2000", description: "Twee slaapcabines, opzetten in 15 minuten." }, "tent"],
    ["sofie", "kajak", { title: "Kajak voor 2 personen", category: "sport", price_day: 25, deposit: 200, city: "Antwerpen", postal_code: "2000", description: "Met peddels en zwemvesten." }],
    ["sofie", "fiets", { title: "Fietsdrager voor 3 fietsen", category: "sport", price_day: 8, deposit: 30, city: "Mechelen", postal_code: "2800" }],
    ["eric", "beton", { title: "Bétonnière 140 L", category: "diy", price_day: 20, deposit: 80, city: "Liège", postal_code: "4020", description: "Moteur électrique, se transporte dans un break." }],
    ["marc", "tondeuse", { title: "Tondeuse thermique 46 cm", category: "garden", price_day: 14, deposit: 50, city: "Charleroi", postal_code: "6000", last_minute: true }],
    ["marc", "shampoo", { title: "Shampouineuse pour moquette", category: "cleaning", price_day: 12, deposit: 40, city: "Charleroi", postal_code: "6000" }],
    ["marc", "cargo", { title: "Vélo cargo électrique", category: "sport", price_day: 35, deposit: 250, city: "Marcinelle", postal_code: "6001", description: "Caisse pour deux enfants, autonomie 60 km." }],
  ];
  const I = {};
  for (const [who, key, it, photo] of items) {
    I[key] = (await C[who]("/api/items", { json: it })).id;
    if (photo) {
      const buf = await (await realFetch(`demo-photos/${photo}.jpg`)).arrayBuffer();
      await C[who](`/api/items/${I[key]}/photos`, { method: "POST", raw: new Uint8Array(buf), type: "image/jpeg" });
    }
  }
  await C.anne(`/api/items/${I.karcher}/promos`, { json: { start_day: add(T, 1), end_day: add(T, 1), percent: 30 } });
  await C.chloe(`/api/items/${I.canon}/promos`, { json: { start_day: add(T, 14), end_day: add(T, 20), percent: 15 } });
  await C.bert(`/api/items/${I.aanhang}/blocks`, { method: "PUT", json: { add: [add(T, 2), add(T, 3)] } });

  // Paiement simulé d'une réservation, et carte pour la caution si besoin.
  const payFor = async (who, id) => {
    const r = await C[who](`/api/bookings/${id}/pay`, { json: {} });
    if (!r.url) return;
    const s = ST.sessions[r.url.split("/").pop()];
    Object.assign(s, { payment_status: "paid", status: "complete" }); ST.intents[s.payment_intent].status = "succeeded";
    await webhook("checkout.session.completed", s);
  };
  const cardFor = async (who, id) => {
    const r = await C[who](`/api/bookings/${id}/deposit-card`, { json: {} });
    if (!r.url) return;
    const s = ST.sessions[r.url.split("/").pop()];
    const si = { id: sid("seti"), object: "setup_intent", status: "succeeded", payment_method: sid("pm"), customer: s.customer }; ST.setups[si.id] = si;
    Object.assign(s, { status: "complete", setup_intent: si.id });
    await webhook("checkout.session.completed", s);
  };
  const book = async (who, item, a, b, message) => (await C[who]("/api/bookings", { json: { item_id: I[item], start_day: add(T, a), end_day: add(T, b), message } })).id;
  const msg = (who, id, body) => C[who](`/api/bookings/${id}/messages`, { json: { body } });
  const act = (who, id, action) => C[who](`/api/bookings/${id}/action`, { json: { action } });
  // Locations passées, terminées, avec avis (dates déplacées dans le passé).
  const past = async (who, owner, item, ago, len, rate, comment, rateBack, commentBack) => {
    const id = await book(who, item, 40 + ago, 40 + ago + len - 1);
    const b = sdb.exec(`SELECT status FROM bookings WHERE id='${id}'`)[0].values[0][0];
    if (b === "pending") await act(owner, id, "accept");
    sdb.run("UPDATE bookings SET start_day=?, end_day=?, status='completed', payment_status=CASE WHEN pay_online=1 THEN 'transferred' ELSE payment_status END, deposit_status=CASE WHEN deposit_hold=1 THEN 'released' ELSE deposit_status END, updated_at=? WHERE id=?", [add(T, -ago - len + 1), add(T, -ago), add(T, -ago + 1) + "T09:00:00.000Z", id]);
    const row = sdb.exec(`SELECT b.total, b.pay_online, u.stripe_account FROM bookings b JOIN users u ON u.id = b.owner_id WHERE b.id='${id}'`)[0].values[0];
    if (row[1] && row[2]) { ST.transfers.push({ id: sid("tr"), object: "transfer", amount: row[0], destination: row[2], kind: "rental", created: Date.parse(add(T, -ago + 1) + "T09:00:00Z") }); bal(row[2]).available += row[0]; }
    await C[who](`/api/bookings/${id}/review`, { json: { rating: rate, comment } });
    if (rateBack) await C[owner](`/api/bookings/${id}/review`, { json: { rating: rateBack, comment: commentBack } });
    return id;
  };
  await past("eric", "dina", "scie", 12, 1, 5, "Scie impeccable et Dina m'a expliqué comment changer la lame. Merci !", 5, "Rendue propre et à l'heure.");
  await past("sofie", "bert", "boor", 20, 2, 5, "Super vriendelijk, alles werkte perfect.", 5, "Fijne huurder!");
  await past("marc", "anne", "haie", 8, 1, 4, "Bon matériel, la rallonge est un vrai plus.", 5, "Très sympa, je relouerai sans souci.");
  await past("eric", "chloe", "raclette", 30, 1, 5, "Soirée raclette réussie, appareil comme neuf.", null);
  await past("chloe", "sofie", "tent", 45, 3, 5, "Tente spacieuse, montage facile. Sofie a même prêté des piquets en plus.", 5, "Netjes teruggebracht.");
  await past("bert", "anne", "tonnelle", 25, 2, 5, "Perfect voor ons tuinfeest!", 4, "Rien à redire.");
  await past("marc", "eric", "beton", 15, 3, 5, "Bétonnière costaud, Éric m'a aidé à la charger.", 5, "Rendue nettoyée, nickel.");

  // Éric (locataire) : une réservation à payer, une demande en attente, une location payée avec caution.
  const k1 = await book("eric", "tonnelle", 9, 10, "Bonjour Anne, c'est pour l'anniversaire de ma fille samedi.");
  await msg("anne", k1, "Avec plaisir Éric ! Je peux te montrer le montage sur place.");
  const k2 = await book("eric", "canon", 6, 7, "Bonjour, je voudrais l'essayer pour un mariage. Il est facile à prendre en main ?");
  const k3 = await book("eric", "perfo", 0, 1, "Pour percer dans du béton, je passe ce matin.");
  await payFor("eric", k3); await cardFor("eric", k3);
  await msg("dina", k3, "C'est noté ! Je suis là à partir de 8 h, rue Saint-Gilles.");
  // Anne (propriétaire) : une demande à traiter, une location à venir payée.
  const k4 = await book("sofie", "karcher", 3, 4, "Dag Anne, voor ons terras. Kan ik hem zaterdagochtend ophalen?");
  void k4;
  const k5 = await book("marc", "haie", 5, 5, "Bonjour, dispo samedi ?");
  await act("anne", k5, "accept");
  await payFor("marc", k5);
  await msg("marc", k5, "Payé ! À samedi.");
  await book("chloe", "echelle", 2, 2, "Bonjour Anne, pour changer une ampoule au plafond :)");
  await book("dina", "verti", 15, 16);
  await C.eric(`/api/favorites/${I.kajak}`, { method: "PUT", json: {} });
  await C.eric(`/api/favorites/${I.cargo}`, { method: "PUT", json: {} });
}

// ---------- Pages de paiement simulé (remplacent les pages de Stripe) ----------
const L = (fr, nl, en) => ({ fr, nl, en })[(window.__lk && window.__lk.S.lang) || "fr"] || fr;
window.__demoStripePage = async (app, p) => {
  const { money, icon, toast, esc } = window.__lk;
  const kind = p[1], id = p[2];
  const go = (h) => { location.hash = h; };
  const shell = (title, body) => {
    app.innerHTML = `<div class="wrap page narrow-page"><div class="demo-pay">
      <p class="demo-tag">${icon("lock")}${L("Étape simulée pour la démo", "Gesimuleerde stap voor de demo", "Simulated step for the demo")}</p>
      <h1>${title}</h1>${body}</div></div>`;
  };
  if (kind === "paiement") {
    const s = ST.sessions[id];
    if (!s) return go("#/");
    if (s.mode === "setup") {
      shell(L("Enregistrer une carte pour la caution", "Kaart registreren voor de waarborg", "Save a card for the deposit"),
        `<p class="lead">${L("Sur le vrai site, cette étape se fait sur la page sécurisée de Stripe. Rien n'est débité : le montant sera seulement bloqué la veille de la location.", "Op de echte site gebeurt dit op de beveiligde pagina van Stripe. Er wordt niets afgeschreven: het bedrag wordt pas de dag voor de huur geblokkeerd.", "On the real site, this happens on Stripe's secure page. Nothing is charged: the amount is only held the day before the rental.")}</p>
        <div class="demo-btns"><button class="btn btn-ink wide" data-r="ok">${icon("check")}${L("Enregistrer une carte qui fonctionne", "Een werkende kaart registreren", "Save a working card")}</button>
        <button class="btn btn-line wide" data-r="fail">${L("Tester une carte refusée", "Een geweigerde kaart testen", "Try a declined card")}</button>
        <button class="btn btn-ghost wide" data-r="cancel">${L("Annuler", "Annuleren", "Cancel")}</button></div>`);
    } else {
      shell(L("Payer la location", "De huur betalen", "Pay for the rental"),
        `<div class="demo-sum"><span>${esc(s.name || "")}</span><b>${money(s.amount_total)}</b></div>
        <p class="lead">${L("Sur le vrai site, la personne paie ici sur la page sécurisée de Stripe, par Bancontact ou par carte.", "Op de echte site betaal je hier op de beveiligde pagina van Stripe, met Bancontact of kaart.", "On the real site, people pay here on Stripe's secure page, by Bancontact or card.")}</p>
        <div class="demo-btns"><button class="btn btn-ink wide" data-r="ok">${L("Payer avec Bancontact (simulé)", "Betalen met Bancontact (gesimuleerd)", "Pay with Bancontact (simulated)")}</button>
        <button class="btn btn-line wide" data-r="ok">${L("Payer par carte (simulé)", "Betalen met kaart (gesimuleerd)", "Pay by card (simulated)")}</button>
        <button class="btn btn-ghost wide" data-r="cancel">${L("Annuler", "Annuleren", "Cancel")}</button></div>`);
    }
    app.querySelectorAll("[data-r]").forEach((b) => b.onclick = async () => {
      app.querySelectorAll("[data-r]").forEach((x) => (x.disabled = true));
      try {
        if (b.dataset.r === "cancel") return go(await backTo(s.cancel_url));
        if (s.mode === "setup") {
          const si = { id: sid("seti"), object: "setup_intent", status: "succeeded", payment_method: sid(b.dataset.r === "fail" ? "pm_fail" : "pm"), customer: s.customer };
          ST.setups[si.id] = si; Object.assign(s, { status: "complete", setup_intent: si.id });
        } else { Object.assign(s, { payment_status: "paid", status: "complete" }); ST.intents[s.payment_intent].status = "succeeded"; }
        await webhook("checkout.session.completed", s); dirty();
        go(await backTo(s.success_url));
      } catch (e) { console.error(e); toast(L("Oups, réessaie.", "Oeps, probeer opnieuw.", "Oops, try again."), "err"); }
    });
    return;
  }
  if (kind === "identite") {
    const vs = (ST.identity || {})[id];
    if (!vs) return go("#/verification");
    shell(L("Vérifier ton identité", "Je identiteit bevestigen", "Verify your identity"),
      `<p class="lead">${L("Sur le vrai site, Stripe demande ici une photo du recto et du verso de la carte d'identité, puis un selfie en direct devant la caméra. Yuniid ne voit jamais ces images.", "Op de echte site vraagt Stripe hier een foto van de voor- en achterkant van de identiteitskaart en daarna een live selfie voor de camera. Yuniid ziet die beelden nooit.", "On the real site, Stripe asks here for a photo of the front and back of the ID card, then a live selfie in front of the camera. Yuniid never sees these images.")}</p>
      <div class="demo-btns"><button class="btn btn-ink wide" data-r="ok">${icon("check")}${L("Réussir la vérification (simulé)", "Controle laten slagen (gesimuleerd)", "Pass the check (simulated)")}</button>
      <button class="btn btn-line wide" data-r="fail">${L("Tester un selfie qui ne correspond pas", "Een selfie testen die niet overeenkomt", "Try a selfie that doesn't match")}</button>
      <button class="btn btn-ghost wide" data-r="cancel">${L("Annuler", "Annuleren", "Cancel")}</button></div>`);
    app.querySelectorAll("[data-r]").forEach((b) => b.onclick = async () => {
      app.querySelectorAll("[data-r]").forEach((x) => (x.disabled = true));
      try {
        if (b.dataset.r === "ok") {
          const me = window.__lk.S.me || {}; const [first, ...last] = (me.name || "Membre Démo").split(" ");
          Object.assign(vs, { status: "verified", last_error: null, _outputs: { first_name: first, last_name: last.join(" "), dob: { day: 14, month: 5, year: 1990 } } });
          const ev = { ...vs }; delete ev._outputs; await webhook("identity.verification_session.verified", ev);
        } else if (b.dataset.r === "fail") {
          Object.assign(vs, { status: "requires_input", last_error: { code: "selfie_face_mismatch" } });
          const ev = { ...vs }; delete ev._outputs; await webhook("identity.verification_session.requires_input", ev);
        }
        dirty(); go(await backTo(vs.return_url));
      } catch (e) { console.error(e); toast(L("Oups, réessaie.", "Oeps, probeer opnieuw.", "Oops, try again."), "err"); }
    });
    return;
  }
  if (kind === "inscription") {
    const a = ST.accounts[id];
    if (!a) return go("#/espace?tab=earnings");
    shell(L("Activer les virements", "Overschrijvingen activeren", "Turn on payouts"),
      `<p class="lead">${L("Sur le vrai site, Stripe demande ici l'identité et l'IBAN du propriétaire. Yuniid ne les voit jamais.", "Op de echte site vraagt Stripe hier de identiteit en het IBAN van de eigenaar. Yuniid ziet die nooit.", "On the real site, Stripe asks here for the owner's identity and IBAN. Yuniid never sees them.")}</p>
      <div class="demo-btns"><button class="btn btn-ink wide" data-r="ok">${icon("check")}${L("Terminer l'inscription (simulé)", "Inschrijving afronden (gesimuleerd)", "Finish signing up (simulated)")}</button>
      <button class="btn btn-ghost wide" data-r="later">${L("Plus tard", "Later", "Later")}</button></div>`);
    app.querySelectorAll("[data-r]").forEach((b) => b.onclick = async () => {
      if (b.dataset.r === "ok") { Object.assign(a, { payouts_enabled: true, details_submitted: true, capabilities: { transfers: "active" } }); await webhook("account.updated", a); dirty(); toast(L("Virements actifs !", "Overschrijvingen actief!", "Payouts active!")); }
      go(await backTo(ST.links[id] || ORIGIN + "/stripe/retour?vers=virements"));
    });
    return;
  }
  if (kind === "virements") {
    const list = [...ST.transfers.filter((t) => t.destination === id), ...(ST.payouts || []).filter((p) => p.account === id).map((p) => ({ ...p, kind: "payout", amount: -p.amount }))].sort((a, b) => b.created - a.created);
    shell(L("Mes virements", "Mijn overschrijvingen", "My payouts"),
      `<p class="lead">${L("Sur le vrai site, ce tableau est celui de Stripe.", "Op de echte site is dit het overzicht van Stripe.", "On the real site, this is Stripe's dashboard.")}</p>
      ${list.length ? `<ul class="demo-tr">${list.map((t) => `<li><span>${new Intl.DateTimeFormat("fr-BE", { day: "numeric", month: "short" }).format(new Date(t.created))} · ${t.kind === "payout" ? L("vers ton compte bancaire", "naar je bankrekening", "to your bank account") : t.kind === "refund" ? L("remboursement", "terugbetaling", "refund") : t.kind === "deposit" ? L("caution retenue", "ingehouden waarborg", "deposit kept") : L("location", "huur", "rental")}</span><b>${t.amount < 0 ? "−" + money(-t.amount) : money(t.amount)}</b></li>`).join("")}</ul>` : `<p class="muted">${L("Aucun virement pour l'instant.", "Nog geen overschrijvingen.", "No payouts yet.")}</p>`}
      <a class="btn btn-line" href="#/espace?tab=earnings">${L("Retour à la cagnotte", "Terug naar de spaarpot", "Back to wallet")}</a>`);
    return;
  }
  go("#/");
};

// ---------- Bandeau de démo ----------
function bar() {
  const el = document.createElement("div");
  el.className = "demo-bar"; el.id = "demo-bar";
  const paint = () => {
    el.innerHTML = `<span><b>${L("Démo", "Demo", "Demo")}</b> · ${L("données fictives, paiements simulés", "fictieve gegevens, gesimuleerde betalingen", "sample data, simulated payments")}</span>
      <span class="demo-acts"><button data-as="anne"><span class="l">${L("Entrer comme Anne, propriétaire", "Inloggen als Anne, eigenaar", "Log in as Anne, owner")}</span><span class="s">${L("Anne (propriétaire)", "Anne (eigenaar)", "Anne (owner)")}</span></button>
      <button data-as="eric"><span class="l">${L("Entrer comme Éric, locataire", "Inloggen als Éric, huurder", "Log in as Éric, renter")}</span><span class="s">${L("Éric (locataire)", "Éric (huurder)", "Éric (renter)")}</span></button>
      <button data-reset>${L("Réinitialiser", "Opnieuw", "Reset")}</button></span>`;
    el.querySelectorAll("[data-as]").forEach((b) => b.onclick = async () => {
      b.disabled = true;
      await fetch("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: b.dataset.as + "@demo.yuniid.be", password: PW }) });
      await window.__lk.refreshMe(); location.hash = "#/espace"; window.__lk.route(); b.disabled = false;
    });
    el.querySelector("[data-reset]").onclick = async () => {
      el.querySelector("[data-reset]").disabled = true;
      await idb.clear(); jar.set(""); location.hash = "#/"; location.reload();
    };
  };
  paint();
  document.body.prepend(el);
  window.addEventListener("hashchange", () => setTimeout(paint, 0));
  return paint;
}

// ---------- Lancement ----------
const appEl = document.getElementById("app");
appEl.innerHTML = `<div class="demo-load"><span class="demo-logo">yuniid</span><p>Préparation de la démo… · Demo wordt klaargezet… · Getting the demo ready…</p><div class="demo-prog"><i></i></div></div>`;
const ready = boot();
ready.then(() => {
  const load = (src) => new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.body.appendChild(s); });
  return load("art.js").then(() => load("i18n.js")).then(() => load("legal.js")).then(() => load("app.js"));
}).then(() => bar()).catch((e) => {
  console.error(e);
  appEl.innerHTML = `<div class="demo-load"><span class="demo-logo">yuniid</span><p>La démo n'a pas pu démarrer dans ce navigateur. Essaie de recharger la page.</p></div>`;
});
})();
