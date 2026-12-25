// Espace admin : membres (nom, e-mail, provenance), audience, annonces, locations et chiffres.
// Mesure d'audience sans cookie : chaque page vue envoie /api/t ; le visiteur est une empreinte
// du jour (adresse IP + navigateur + jour + secret), jamais stockée en clair, impossible à suivre d'un jour à l'autre.
import { json, fail, body, nowIso, today, addDays, str, int } from "./util.js";
import { currentUser, requireUser } from "./auth.js";
import { feeNow } from "./identity.js";

const BOTS = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|preview|lighthouse|headless|curl|wget|python|monitor/i;
const SEARCH = { google: "Google", bing: "Bing", duckduckgo: "DuckDuckGo", yahoo: "Yahoo", ecosia: "Ecosia", qwant: "Qwant", yandex: "Yandex", brave: "Brave" };
const SOCIAL = { facebook: "Facebook", fb: "Facebook", instagram: "Instagram", whatsapp: "WhatsApp", messenger: "Messenger", tiktok: "TikTok", linkedin: "LinkedIn", "t.co": "X (Twitter)", twitter: "X (Twitter)", "x.com": "X (Twitter)", pinterest: "Pinterest", youtube: "YouTube", reddit: "Reddit", snapchat: "Snapchat", telegram: "Telegram" };

// D'où vient la personne : utm_source en priorité, sinon le site précédent.
export function sourceOf(utm, refHost, selfHost) {
  const u = String(utm || "").toLowerCase().trim();
  if (u) {
    for (const [k, v] of Object.entries({ ...SEARCH, ...SOCIAL })) if (u.includes(k)) return v;
    return u.slice(0, 40);
  }
  const h = String(refHost || "").toLowerCase().replace(/^www\./, "");
  if (!h || h === selfHost || h.endsWith("." + selfHost)) return "Direct";
  if (/stripe\.com$/.test(h)) return "Stripe";
  for (const [k, v] of Object.entries(SEARCH)) if (h.includes(k + ".")) return v;
  for (const [k, v] of Object.entries(SOCIAL)) if (h === k || h.includes(k)) return v;
  if (/mail|outlook|gmail/.test(h)) return "E-mail";
  return h.slice(0, 60);
}
const hostOf = (r) => { try { return new URL(r).hostname.replace(/^www\./, ""); } catch { return ""; } };
const deviceOf = (ua) => /ipad|tablet/i.test(ua) ? "tablet" : /mobi|iphone|android/i.test(ua) ? "mobile" : "desktop";
async function visitorOf(request, env, day) {
  const ip = request.headers.get("cf-connecting-ip") || "";
  const ua = request.headers.get("user-agent") || "";
  const d = new TextEncoder().encode(`${ip}|${ua}|${day}|${env.STRIPE_WEBHOOK_SECRET || env.ID_FEE || "yuniid"}`);
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", d))].slice(0, 8).map((x) => x.toString(16).padStart(2, "0")).join("");
}

// POST /api/t  { path, ref, utm_source, utm_medium, utm_campaign, lang }
export async function track(request, env) {
  const ua = request.headers.get("user-agent") || "";
  if (BOTS.test(ua)) return json({ ok: true });
  const d = await body(request).catch(() => ({}));
  const path = str(d.path, 200).split("?")[0] || "/";
  if (/^\/(admin|api)/.test(path)) return json({ ok: true });
  const user = await currentUser(request, env).catch(() => null);
  if (user && user.is_admin) return json({ ok: true }); // tes propres visites ne comptent pas
  const day = today(), self = new URL(request.url).hostname.replace(/^www\./, "");
  const refHost = hostOf(d.ref);
  await env.DB.prepare("INSERT INTO visits (day, ts, visitor, path, source, medium, campaign, ref_host, device, country, lang, user_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
    .bind(day, nowIso(), await visitorOf(request, env, day), path, sourceOf(d.utm_source, refHost, self), str(d.utm_medium, 40) || null, str(d.utm_campaign, 60) || null,
      refHost && refHost !== self ? refHost.slice(0, 80) : null, deviceOf(ua), (request.cf && request.cf.country) || request.headers.get("cf-ipcountry") || null,
      ["fr", "nl", "en"].includes(d.lang) ? d.lang : null, user ? user.id : null).run();
  return json({ ok: true });
}

async function requireAdmin(request, env) {
  const u = await requireUser(request, env);
  if (!u.is_admin) fail(403, "forbidden");
  return u;
}
const all = async (env, sql, ...b) => (await env.DB.prepare(sql).bind(...b).all()).results;
const one = (env, sql, ...b) => env.DB.prepare(sql).bind(...b).first();

// GET /api/admin/overview?days=30
export async function overview(request, env) {
  await requireAdmin(request, env);
  const url = new URL(request.url);
  const days = int(url.searchParams.get("days"), 1, 365, 30);
  const t = today(), from = addDays(t, -(days - 1)), fromIso = from + "T00:00:00";
  const [users, items, bookings, money, signups, visits, sources, pages, devices, countries, langs, refs, signSrc, newUsers, visitsToday] = await Promise.all([
    one(env, `SELECT COUNT(*) total, SUM(created_at >= ?) recent, SUM(substr(created_at,1,10) = ?) today, SUM(id_status = 'verified') verified,
      SUM(payouts_ready = 1) payouts, SUM(last_seen_at >= ?) active FROM users`, fromIso, t, fromIso),
    one(env, `SELECT COUNT(*) total, SUM(status = 'active') active, SUM(created_at >= ?) recent FROM items`, fromIso),
    all(env, `SELECT status, COUNT(*) n FROM bookings WHERE created_at >= ? GROUP BY status`, fromIso),
    one(env, `SELECT COUNT(*) n, COALESCE(SUM(total),0) volume, COALESCE(SUM(fee),0) fees FROM bookings
      WHERE created_at >= ? AND payment_status IN ('paid','transferred')`, fromIso),
    all(env, `SELECT substr(created_at,1,10) day, COUNT(*) n FROM users WHERE created_at >= ? GROUP BY day`, fromIso),
    all(env, `SELECT day, COUNT(*) views, COUNT(DISTINCT visitor) visitors FROM visits WHERE day >= ? GROUP BY day`, from),
    all(env, `SELECT source, COUNT(DISTINCT visitor || day) visitors, COUNT(*) views FROM visits WHERE day >= ? GROUP BY source ORDER BY visitors DESC LIMIT 15`, from),
    all(env, `SELECT path, COUNT(*) views FROM visits WHERE day >= ? GROUP BY path ORDER BY views DESC LIMIT 15`, from),
    all(env, `SELECT device k, COUNT(DISTINCT visitor || day) n FROM visits WHERE day >= ? GROUP BY device ORDER BY n DESC`, from),
    all(env, `SELECT COALESCE(country,'?') k, COUNT(DISTINCT visitor || day) n FROM visits WHERE day >= ? GROUP BY k ORDER BY n DESC LIMIT 10`, from),
    all(env, `SELECT COALESCE(lang,'?') k, COUNT(DISTINCT visitor || day) n FROM visits WHERE day >= ? GROUP BY k ORDER BY n DESC`, from),
    all(env, `SELECT ref_host k, COUNT(*) n FROM visits WHERE day >= ? AND ref_host IS NOT NULL GROUP BY ref_host ORDER BY n DESC LIMIT 10`, from),
    all(env, `SELECT COALESCE(signup_source,'?') k, COUNT(*) n FROM users WHERE created_at >= ? GROUP BY k ORDER BY n DESC`, fromIso),
    all(env, `SELECT id, name, email, city, created_at, signup_source FROM users ORDER BY created_at DESC LIMIT 8`),
    one(env, `SELECT COUNT(*) views, COUNT(DISTINCT visitor) visitors FROM visits WHERE day = ?`, t),
  ]);
  const series = [];
  for (let i = 0; i < days; i++) {
    const d = addDays(from, i), v = visits.find((x) => x.day === d), s = signups.find((x) => x.day === d);
    series.push({ day: d, views: v ? v.views : 0, visitors: v ? v.visitors : 0, signups: s ? s.n : 0 });
  }
  const totV = series.reduce((a, x) => a + x.visitors, 0);
  return json({ days, from, today: t, users, items, money, today_visits: visitsToday,
    bookings: Object.fromEntries(bookings.map((b) => [b.status, b.n])), series,
    visitors: totV, views: series.reduce((a, x) => a + x.views, 0),
    conversion: totV ? Math.round(((users.recent || 0) / totV) * 1000) / 10 : null,
    sources, pages, devices, countries, langs, refs, signup_sources: signSrc, new_users: newUsers });
}

// GET /api/admin/users?q=&sort=&page=
export async function users(request, env) {
  await requireAdmin(request, env);
  const url = new URL(request.url);
  const q = str(url.searchParams.get("q"), 80).toLowerCase();
  const page = int(url.searchParams.get("page"), 1, 1000, 1), per = 50;
  const order = { recent: "u.created_at DESC", name: "u.name COLLATE NOCASE", seen: "u.last_seen_at DESC", items: "items DESC" }[url.searchParams.get("sort")] || "u.created_at DESC";
  // Filtre : membres sans date de naissance, ou dont l'âge n'est pas encore vérifié sur pièce d'identité.
  const only = { birth_missing: "u.birth_date IS NULL", age_unverified: "u.birth_verified = 0" }[url.searchParams.get("only")];
  const conds = [q ? "(lower(u.email) LIKE ?1 OR lower(u.name) LIKE ?1 OR lower(u.city) LIKE ?1 OR lower(COALESCE(u.signup_source,'')) LIKE ?1)" : "", only || ""].filter(Boolean);
  const where = conds.length ? "WHERE " + conds.join(" AND ") : "";
  const sql = `SELECT u.id, u.name, u.email, u.city, u.postal_code, u.phone, u.lang, u.created_at, u.last_seen_at, u.id_status, u.payouts_ready, u.is_admin, u.birth_date, u.birth_verified,
      u.signup_source, u.signup_ref, u.signup_landing, u.signup_campaign,
      (SELECT COUNT(*) FROM items i WHERE i.owner_id = u.id) items,
      (SELECT COUNT(*) FROM bookings b WHERE b.renter_id = u.id) rentals,
      (SELECT COUNT(*) FROM bookings b WHERE b.owner_id = u.id AND b.status IN ('accepted','completed')) lendings
    FROM users u ${where} ORDER BY ${order} LIMIT ${per} OFFSET ${(page - 1) * per}`;
  const rows = q ? await all(env, sql, `%${q}%`) : await all(env, sql);
  const total = q ? (await one(env, `SELECT COUNT(*) n FROM users u ${where}`, `%${q}%`)).n : (await one(env, `SELECT COUNT(*) n FROM users u ${where}`)).n;
  return json({ users: rows.map(({ birth_date, ...r }) => ({ ...r, age: ageOf(birth_date), birth_date, payouts_ready: !!r.payouts_ready, is_admin: !!r.is_admin, birth_verified: !!r.birth_verified })), total, page, per });
}

const ageOf = (d) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || "");
  if (!m) return null;
  const n = new Date(); let a = n.getUTCFullYear() - +m[1];
  if (n.getUTCMonth() + 1 < +m[2] || (n.getUTCMonth() + 1 === +m[2] && n.getUTCDate() < +m[3])) a--;
  return a;
};

// GET /api/admin/users.csv : export des membres (Excel, Google Sheets).
export async function usersCsv(request, env) {
  await requireAdmin(request, env);
  const rows = await all(env, `SELECT u.name, u.email, u.city, u.postal_code, u.phone, u.lang, u.created_at, u.last_seen_at, u.birth_date, u.birth_verified, u.id_status, u.signup_source, u.signup_ref, u.signup_landing, u.signup_campaign,
    (SELECT COUNT(*) FROM items i WHERE i.owner_id = u.id) items, (SELECT COUNT(*) FROM bookings b WHERE b.renter_id = u.id) rentals FROM users u ORDER BY u.created_at DESC`);
  const head = ["nom", "email", "ville", "code_postal", "telephone", "langue", "inscription", "derniere_visite", "date_naissance", "age_verifie", "identite", "source", "site_precedent", "premiere_page", "campagne", "annonces", "locations"];
  const cell = (v) => { const s = String(v ?? ""); return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = "\ufeff" + [head.join(";"), ...rows.map((r) => Object.values(r).map(cell).join(";"))].join("\r\n");
  return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="yuniid-membres-${today()}.csv"`, "cache-control": "no-store" } });
}

// GET /api/admin/activity : dernières annonces et locations.
export async function activity(request, env) {
  await requireAdmin(request, env);
  const [items, bookings] = await Promise.all([
    all(env, `SELECT i.id, i.title, i.city, i.price_day, i.status, i.created_at, i.views, u.name owner FROM items i JOIN users u ON u.id = i.owner_id ORDER BY i.created_at DESC LIMIT 50`),
    all(env, `SELECT b.id, b.status, b.start_day, b.end_day, b.total, b.fee, b.payment_status, b.created_at, i.title, o.name owner, r.name renter
      FROM bookings b JOIN items i ON i.id = b.item_id JOIN users o ON o.id = b.owner_id JOIN users r ON r.id = b.renter_id ORDER BY b.created_at DESC LIMIT 50`),
  ]);
  return json({ items, bookings });
}

// GET /api/admin/brief?since=ISO : le compte rendu de Jarvis (/jarvis) depuis la dernière visite.
export async function brief(request, env) {
  const me = await requireAdmin(request, env);
  const url = new URL(request.url);
  const now = new Date(), min = new Date(now - 90 * 864e5);
  let since = new Date(url.searchParams.get("since") || "");
  if (isNaN(since) || since > now) since = new Date(now - 864e5);
  if (since < min) since = min;
  const s = since.toISOString().slice(0, 19), sDay = s.slice(0, 10), t = today();
  const [users, verified, items, newItems, bookings, pending, money, visits, sources, totals, waiting, todayV, fee] = await Promise.all([
    one(env, `SELECT COUNT(*) n FROM users WHERE created_at >= ?`, s),
    one(env, `SELECT COUNT(*) n FROM users WHERE id_verified_at >= ?`, s),
    one(env, `SELECT COUNT(*) n FROM items WHERE created_at >= ?`, s),
    all(env, `SELECT i.title, i.city FROM items i WHERE i.created_at >= ? ORDER BY i.created_at DESC LIMIT 5`, s),
    one(env, `SELECT COUNT(*) n FROM bookings WHERE created_at >= ?`, s),
    one(env, `SELECT COUNT(*) n FROM bookings WHERE status = 'pending'`),
    one(env, `SELECT COUNT(*) n, COALESCE(SUM(total),0) volume, COALESCE(SUM(fee),0) fees FROM bookings WHERE created_at >= ? AND payment_status IN ('paid','transferred')`, s),
    one(env, `SELECT COUNT(DISTINCT visitor || day) visitors, COUNT(*) views FROM visits WHERE day >= ?`, sDay),
    all(env, `SELECT source, COUNT(DISTINCT visitor || day) n FROM visits WHERE day >= ? GROUP BY source ORDER BY n DESC LIMIT 3`, sDay),
    one(env, `SELECT (SELECT COUNT(*) FROM users) users, (SELECT COUNT(*) FROM users WHERE id_status = 'verified') verified,
      (SELECT COUNT(*) FROM items WHERE status = 'active') active, (SELECT COUNT(*) FROM items WHERE status = 'paused') paused`),
    one(env, `SELECT COUNT(*) n FROM items WHERE status = 'paused' AND owner_id IN (SELECT id FROM users WHERE id_status != 'verified')`),
    one(env, `SELECT COUNT(DISTINCT visitor) visitors FROM visits WHERE day = ?`, t),
    feeNow(env),
  ]);
  return json({ name: String(me.name || "").split(" ")[0], since: s, now: now.toISOString(),
    users: users.n, verified: verified.n, items: items.n, new_items: newItems, bookings: bookings.n, pending: pending.n,
    money, visits, sources, totals, waiting: waiting.n, today_visitors: todayV.visitors, free_left: fee.free_left || 0 });
}
