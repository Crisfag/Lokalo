// Matériel : annonces, recherche, calendrier, indisponibilités, promotions, photos.
import { json, fail, body, uid, nowIso, today, addDays, isDay, dayRange, str, int, percentFor, quote } from "./util.js";
import { ownerOnline, onlinePercent } from "./stripe.js";
import { requireUser, currentUser } from "./auth.js";
import { requireVerified } from "./identity.js";
import { statsOf } from "./reviews.js";
import { indexNow, CAT_SLUG } from "./seo.js";

export const CATEGORIES = ["diy", "garden", "cleaning", "moving", "party", "sport", "photo", "camping", "kids", "other"];
export const MAX_PHOTOS = 6;
const MAX_HORIZON = 731; // jours : deux ans au plus

// Province d'après le code postal belge.
export function province(cp) {
  const n = parseInt(cp, 10);
  if (!(n >= 1000 && n <= 9999)) return "";
  if (n < 1300) return "BRU";
  if (n < 1500) return "WBR";
  if (n < 2000) return "VBR";
  if (n < 3000) return "ANT";
  if (n < 3500) return "VBR";
  if (n < 4000) return "LIM";
  if (n < 5000) return "LIE";
  if (n < 6000) return "NAM";
  if (n < 6600) return "HAI";
  if (n < 7000) return "LUX";
  if (n < 8000) return "HAI";
  if (n < 9000) return "WVL";
  return "OVL";
}

const chunks = (arr, n = 90) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));

// Indisponibilités, réservations acceptées et promotions d'un lot d'objets sur une période.
async function loadState(env, ids, from, to) {
  const st = new Map(ids.map((id) => [id, { blocked: new Set(), booked: new Set(), closed: new Set(), promos: [] }]));
  for (const c of chunks(ids)) {
    const q = c.map(() => "?").join(",");
    const [blocks, books, promos, until] = await Promise.all([
      env.DB.prepare(`SELECT item_id, day FROM item_blocks WHERE item_id IN (${q}) AND day BETWEEN ? AND ?`).bind(...c, from, to).all(),
      env.DB.prepare(`SELECT item_id, start_day, end_day FROM bookings WHERE item_id IN (${q}) AND status = 'accepted' AND start_day <= ? AND end_day >= ?`).bind(...c, to, from).all(),
      env.DB.prepare(`SELECT id, item_id, start_day, end_day, percent FROM item_promos WHERE item_id IN (${q}) AND end_day >= ? ORDER BY start_day`).bind(...c, today()).all(),
      env.DB.prepare(`SELECT id, available_until FROM items WHERE id IN (${q}) AND available_until IS NOT NULL AND available_until < ?`).bind(...c, to).all(),
    ]);
    // Après la période choisie par le loueur, l'objet n'est plus proposé.
    for (const r of until.results) { const s = addDays(r.available_until, 1); for (const d of dayRange(s > from ? s : from, to)) { st.get(r.id).closed.add(d); st.get(r.id).blocked.add(d); } }
    for (const r of blocks.results) st.get(r.item_id).blocked.add(r.day);
    for (const r of books.results) for (const d of dayRange(r.start_day < from ? from : r.start_day, r.end_day > to ? to : r.end_day)) st.get(r.item_id).booked.add(d);
    for (const r of promos.results) st.get(r.item_id).promos.push(r);
  }
  return st;
}

export async function isAvailable(env, itemId, start, end) {
  const st = (await loadState(env, [itemId], start, end)).get(itemId);
  return st.blocked.size === 0 && st.booked.size === 0;
}
export async function promosOf(env, itemId) {
  return (await env.DB.prepare("SELECT id, start_day, end_day, percent FROM item_promos WHERE item_id = ? AND end_day >= ? ORDER BY start_day").bind(itemId, today()).all()).results;
}

const firstPhoto = (p) => { try { return JSON.parse(p)[0] || null; } catch { return null; } };

const LIST_SQL = `SELECT i.id, i.title, i.category, i.city, i.postal_code, i.price_day, i.deposit, i.min_days, i.instant_book,
  i.last_minute, i.auto_promo, i.discount_3d, i.discount_7d, i.views, i.photos, i.owner_id, i.created_at, u.name AS owner_name, u.avatar AS owner_avatar,
  (SELECT ROUND(AVG(rating), 1) FROM reviews r WHERE r.item_id = i.id AND r.target_id = i.owner_id AND r.published = 1) AS rating,
  (SELECT COUNT(*) FROM reviews r WHERE r.item_id = i.id AND r.target_id = i.owner_id AND r.published = 1) AS reviews
  FROM items i JOIN users u ON u.id = i.owner_id`;

function card(it, st, t) {
  const tm = addDays(t, 1);
  const free = (d) => !st.blocked.has(d) && !st.booked.has(d);
  return {
    id: it.id, title: it.title, category: it.category, city: it.city, postal_code: it.postal_code,
    province: province(it.postal_code), price_day: it.price_day, deposit: it.deposit, min_days: it.min_days,
    instant_book: !!it.instant_book, last_minute: !!it.last_minute, photo: firstPhoto(it.photos),
    owner_id: it.owner_id, owner_name: (it.owner_name || "").split(" ")[0], owner_avatar: it.owner_avatar || "", rating: it.rating, reviews: it.reviews,
    discount_3d: it.discount_3d, discount_7d: it.discount_7d, created_at: it.created_at,
    free_today: free(t), free_tomorrow: free(tm),
    promo_today: free(t) ? percentFor(it, t, st.promos, t) : 0,
    promo_tomorrow: free(tm) ? percentFor(it, tm, st.promos, t) : 0,
    next_promo: st.promos.find((p) => p.end_day >= t) || null,
  };
}

export async function search(request, env) {
  const u = new URL(request.url).searchParams;
  const where = ["i.status = 'active'"], args = [];
  const q = str(u.get("q"), 80);
  if (q) { where.push("(i.title LIKE ? OR i.description LIKE ?)"); args.push(`%${q}%`, `%${q}%`); }
  if (CATEGORIES.includes(u.get("category"))) { where.push("i.category = ?"); args.push(u.get("category")); }
  const city = str(u.get("city"), 60);
  if (city) { where.push("(i.city = ? COLLATE NOCASE OR i.postal_code = ?)"); args.push(city, city); }
  if (u.get("max")) { where.push("i.price_day <= ?"); args.push(int(u.get("max"), 0, 1e7) * 100); }
  if (u.get("free") === "1") where.push("i.price_day = 0");
  if (u.get("instant") === "1") where.push("i.instant_book = 1");
  if (u.get("owner")) { where.push("i.owner_id = ?"); args.push(str(u.get("owner"), 40)); }
  const sort = { price: "i.price_day ASC", price_desc: "i.price_day DESC", rating: "rating DESC NULLS LAST, reviews DESC", popular: "i.views DESC" }[u.get("sort")] || "i.created_at DESC";
  if (u.get("ids")) { const ids = str(u.get("ids"), 2000).split(",").filter((x) => /^[a-z0-9]+$/.test(x)).slice(0, 60); where.push(`i.id IN (${ids.map(() => "?").join(",") || "''"})`); args.push(...ids); }
  const rows = (await env.DB.prepare(`${LIST_SQL} WHERE ${where.join(" AND ")} ORDER BY ${sort} LIMIT 300`).bind(...args).all()).results;

  const t = today();
  const start = isDay(u.get("start")) ? u.get("start") : null;
  const end = start ? (isDay(u.get("end")) && u.get("end") >= start ? u.get("end") : start) : null;
  const from = start && start < t ? start : t;
  const to = end && end > addDays(t, 1) ? end : addDays(t, 1);
  const st = await loadState(env, rows.map((r) => r.id), from, to);
  const prov = str(u.get("province"), 3);

  let items = rows.filter((r) => !prov || province(r.postal_code) === prov).map((r) => {
    const s = st.get(r.id), c = card(r, s, t);
    if (start) {
      const ok = dayRange(start, end).every((d) => !s.blocked.has(d) && !s.booked.has(d));
      if (!ok) return null;
      c.quote = quote(r, start, end, s.promos);
    }
    return c;
  }).filter(Boolean);
  if (u.get("deals") === "1") items = items.filter((c) => c.promo_today || c.promo_tomorrow || c.next_promo);
  const page = int(u.get("page"), 1, 50, 1), per = int(u.get("per"), 6, 60, 24);
  return json({ items: items.slice((page - 1) * per, page * per), total: items.length, page, pages: Math.max(1, Math.ceil(items.length / per)) });
}

// Bons plans : libre aujourd'hui ou demain avec une remise.
export async function deals(request, env) {
  const t = today();
  const rows = (await env.DB.prepare(
    `${LIST_SQL} WHERE i.status = 'active' AND (i.auto_promo > 0 OR EXISTS (SELECT 1 FROM item_promos p WHERE p.item_id = i.id AND p.start_day <= ? AND p.end_day >= ?))
     ORDER BY i.created_at DESC LIMIT 200`
  ).bind(addDays(t, 1), t).all()).results;
  const st = await loadState(env, rows.map((r) => r.id), t, addDays(t, 1));
  const items = rows.map((r) => card(r, st.get(r.id), t)).filter((c) => c.promo_today || c.promo_tomorrow)
    .sort((a, b) => Math.max(b.promo_today, b.promo_tomorrow) - Math.max(a.promo_today, a.promo_tomorrow));
  return json({ items: items.slice(0, 24) });
}

export async function latest(request, env) {
  const rows = (await env.DB.prepare(`${LIST_SQL} WHERE i.status = 'active' ORDER BY i.created_at DESC LIMIT 12`).all()).results;
  const t = today();
  const st = await loadState(env, rows.map((r) => r.id), t, addDays(t, 1));
  const [stats] = await Promise.all([
    env.DB.prepare("SELECT (SELECT COUNT(*) FROM items WHERE status='active') items, (SELECT COUNT(DISTINCT city) FROM items WHERE status='active') cities, (SELECT COUNT(*) FROM users) members").first(),
  ]);
  return json({ items: rows.map((r) => card(r, st.get(r.id), t)), stats });
}

async function ownedItem(request, env, id) {
  const user = await requireUser(request, env);
  const item = await env.DB.prepare("SELECT * FROM items WHERE id = ?").bind(id).first();
  if (!item) fail(404, "not_found");
  if (item.owner_id !== user.id) fail(403, "forbidden");
  return { user, item };
}

export async function detail(request, env, id) {
  const it = await env.DB.prepare(
    `SELECT i.*, u.name AS owner_name, u.city AS owner_city, u.bio AS owner_bio, u.avatar AS owner_avatar, u.created_at AS owner_since
       FROM items i JOIN users u ON u.id = i.owner_id WHERE i.id = ?`
  ).bind(id).first();
  if (!it) fail(404, "not_found");
  const viewer = await currentUser(request, env);
  const mine = viewer && viewer.id === it.owner_id;
  if (it.status !== "active" && !mine) fail(404, "not_found");
  if (!mine && env.ctx) env.ctx.waitUntil(env.DB.prepare("UPDATE items SET views = views + 1 WHERE id = ?").bind(id).run());
  const t = today();
  const to = addDays(t, mine ? 365 : 240);
  const st = (await loadState(env, [id], t, to)).get(id);
  const calendar = dayRange(t, to).map((d) => ({
    day: d, state: st.booked.has(d) ? "booked" : st.closed.has(d) ? "closed" : st.blocked.has(d) ? "blocked" : "free",
    percent: percentFor(it, d, st.promos, t),
  }));
  const [reviews, ownerStats, similarRows, fav, ownerCount] = await Promise.all([
    env.DB.prepare(`SELECT r.rating, r.comment, r.created_at, u.name AS author FROM reviews r JOIN users u ON u.id = r.author_id
                     WHERE r.item_id = ? AND r.target_id = ? AND r.published = 1 ORDER BY r.created_at DESC LIMIT 30`).bind(id, it.owner_id).all(),
    statsOf(env, it.owner_id),
    env.DB.prepare(`${LIST_SQL} WHERE i.status = 'active' AND i.id != ? AND (i.category = ? OR i.owner_id = ?) ORDER BY (i.city = ?) DESC, i.created_at DESC LIMIT 8`).bind(id, it.category, it.owner_id, it.city).all(),
    viewer ? env.DB.prepare("SELECT 1 FROM favorites WHERE user_id = ? AND item_id = ?").bind(viewer.id, id).first() : null,
    env.DB.prepare("SELECT COUNT(*) n FROM items WHERE owner_id = ? AND status = 'active'").bind(it.owner_id).first(),
  ]);
  const sim = similarRows.results;
  const online = (await ownerOnline(env, it.owner_id)) && it.price_day > 0;
  const simState = await loadState(env, sim.map((r) => r.id), t, addDays(t, 1));
  const similar = sim.map((r) => card(r, simState.get(r.id), t));
  return json({
    item: {
      id: it.id, title: it.title, description: it.description, category: it.category, city: it.city,
      postal_code: it.postal_code, province: province(it.postal_code), price_day: it.price_day, deposit: it.deposit,
      min_days: it.min_days, instant_book: !!it.instant_book, last_minute: !!it.last_minute, auto_promo: it.auto_promo,
      discount_3d: it.discount_3d, discount_7d: it.discount_7d, views: it.views, deposit_hold: !!it.deposit_hold,
      photos: JSON.parse(it.photos || "[]"), status: it.status, created_at: it.created_at, available_until: it.available_until || null,
    },
    owner: { id: it.owner_id, name: it.owner_name.split(" ")[0], city: it.owner_city, bio: it.owner_bio, avatar: it.owner_avatar, since: it.owner_since, rating: ownerStats.as_owner.rating, reviews: ownerStats.as_owner.reviews, as_renter: ownerStats.as_renter, items: ownerCount.n },
    calendar, promos: st.promos, max_photos: MAX_PHOTOS, reviews: reviews.results, mine: !!mine, today: t, similar, favorite: !!fav, pay_online: online, fee_percent: onlinePercent(env, online),
    deposit_card: !!(online && it.deposit_hold && it.deposit > 0),
  });
}

export async function getQuote(request, env, id) {
  const u = new URL(request.url).searchParams;
  const it = await env.DB.prepare("SELECT * FROM items WHERE id = ?").bind(id).first();
  if (!it) fail(404, "not_found");
  const start = u.get("start"), end = u.get("end") || start;
  if (!isDay(start) || !isDay(end) || end < start) fail(400, "bad_dates");
  const online = (await ownerOnline(env, it.owner_id)) && it.price_day > 0;
  return json({ quote: quote(it, start, end, await promosOf(env, id), onlinePercent(env, online)), available: await isAvailable(env, id, start, end), pay_online: online });
}

function readItem(b, user) {
  const title = str(b.title, 90);
  if (title.length < 3) fail(400, "title_required");
  if (!CATEGORIES.includes(b.category)) fail(400, "bad_category");
  const postal = str(b.postal_code, 4);
  if (!province(postal)) fail(400, "bad_postal_code");
  const city = str(b.city, 60) || user.city;
  if (!city) fail(400, "city_required");
  return {
    title, category: b.category, city, postal_code: postal, description: str(b.description, 3000),
    price_day: int(Number(b.price_day) * 100, 0, 100000, 0), deposit: int(Number(b.deposit) * 100, 0, 500000, 0),
    min_days: int(b.min_days, 1, 30, 1), instant_book: b.instant_book ? 1 : 0, last_minute: b.last_minute ? 1 : 0,
    auto_promo: int(b.auto_promo, 0, 70, 0), deposit_hold: b.deposit_hold ? 1 : 0, status: b.status === "paused" ? "paused" : "active",
    discount_3d: int(b.discount_3d, 0, 60, 0), discount_7d: int(b.discount_7d, 0, 70, 0),
  };
}

// Période de disponibilité : une date (au plus deux ans), ou rien pour « sans limite ».
function readUntil(v) {
  if (v === null || v === "" || v === undefined) return null;
  const t = today();
  if (!isDay(v) || v < t || v > addDays(t, MAX_HORIZON)) fail(400, "bad_until");
  return v;
}

export async function setAvailability(request, env, id) {
  await ownedItem(request, env, id);
  const until = readUntil((await body(request)).available_until);
  await env.DB.prepare("UPDATE items SET available_until = ? WHERE id = ?").bind(until, id).run();
  return json({ ok: true, available_until: until });
}

export async function create(request, env) {
  const user = await requireUser(request, env);
  requireVerified(env, user);
  const v = readItem(await body(request), user);
  const n = await env.DB.prepare("SELECT COUNT(*) n FROM items WHERE owner_id = ?").bind(user.id).first();
  if (n.n >= 100) fail(400, "too_many_items");
  const id = uid(8);
  await env.DB.prepare(
    `INSERT INTO items (id, owner_id, title, description, category, city, postal_code, price_day, deposit, min_days, instant_book, last_minute, auto_promo, discount_3d, discount_7d, status, created_at, deposit_hold)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).bind(id, user.id, v.title, v.description, v.category, v.city, v.postal_code, v.price_day, v.deposit, v.min_days,
    v.instant_book, v.last_minute, v.auto_promo, v.discount_3d, v.discount_7d, v.status, nowIso(), v.deposit_hold).run();
  if (v.status === "active") indexNow(env, [`/objet/${id}`, "/", "/explorer", `/location/${CAT_SLUG[v.category] || "autre"}`]);
  return json({ id }, 201);
}

export async function update(request, env, id) {
  const { user } = await ownedItem(request, env, id);
  const v = readItem(await body(request), user);
  // Remettre une annonce en ligne demande un compte certifié (une annonce en pause peut toujours être modifiée).
  if (v.status === "active") requireVerified(env, user);
  await env.DB.prepare(
    `UPDATE items SET title=?, description=?, category=?, city=?, postal_code=?, price_day=?, deposit=?, min_days=?,
       instant_book=?, last_minute=?, auto_promo=?, discount_3d=?, discount_7d=?, status=?, deposit_hold=? WHERE id=?`
  ).bind(v.title, v.description, v.category, v.city, v.postal_code, v.price_day, v.deposit, v.min_days,
    v.instant_book, v.last_minute, v.auto_promo, v.discount_3d, v.discount_7d, v.status, v.deposit_hold, id).run();
  if (v.status === "active") indexNow(env, [`/objet/${id}`]);
  return json({ ok: true });
}

export async function remove(request, env, id) {
  const { item } = await ownedItem(request, env, id);
  const active = await env.DB.prepare("SELECT COUNT(*) n FROM bookings WHERE item_id = ? AND status IN ('pending','accepted') AND end_day >= ?").bind(id, today()).first();
  if (active.n) fail(409, "has_bookings");
  for (const key of JSON.parse(item.photos || "[]")) await env.PHOTOS.delete(key);
  await env.DB.prepare("DELETE FROM items WHERE id = ?").bind(id).run();
  return json({ ok: true });
}

export async function setBlocks(request, env, id) {
  await ownedItem(request, env, id);
  const b = await body(request);
  const add = (Array.isArray(b.add) ? b.add : []).filter(isDay).slice(0, 400);
  const del = (Array.isArray(b.remove) ? b.remove : []).filter(isDay).slice(0, 400);
  const stmts = [
    ...add.map((d) => env.DB.prepare("INSERT OR IGNORE INTO item_blocks (item_id, day) VALUES (?, ?)").bind(id, d)),
    ...del.map((d) => env.DB.prepare("DELETE FROM item_blocks WHERE item_id = ? AND day = ?").bind(id, d)),
  ];
  if (stmts.length) await env.DB.batch(stmts);
  await env.DB.prepare("DELETE FROM item_blocks WHERE item_id = ? AND day < ?").bind(id, today()).run();
  return json({ ok: true });
}

export async function addPromo(request, env, id) {
  await ownedItem(request, env, id);
  const b = await body(request);
  const t = today();
  const start = isDay(b.start_day) ? b.start_day : null, end = isDay(b.end_day) ? b.end_day : start;
  if (!start || end < start || start < t || end > addDays(t, 365)) fail(400, "bad_dates");
  const percent = int(b.percent, 5, 70, 0);
  if (!percent) fail(400, "bad_percent");
  const pid = uid(8);
  await env.DB.prepare("INSERT INTO item_promos (id, item_id, start_day, end_day, percent, created_at) VALUES (?,?,?,?,?,?)")
    .bind(pid, id, start, end, percent, nowIso()).run();
  return json({ id: pid }, 201);
}

export async function deletePromo(request, env, id, pid) {
  await ownedItem(request, env, id);
  await env.DB.prepare("DELETE FROM item_promos WHERE id = ? AND item_id = ?").bind(pid, id).run();
  return json({ ok: true });
}

// Tableau de bord du propriétaire : état de demain et suggestion de promo.
export async function mine(request, env) {
  const user = await requireUser(request, env);
  const rows = (await env.DB.prepare(`${LIST_SQL} WHERE i.owner_id = ? ORDER BY i.created_at DESC`).bind(user.id).all()).results;
  const status = new Map((await env.DB.prepare("SELECT id, status FROM items WHERE owner_id = ?").bind(user.id).all()).results.map((r) => [r.id, r.status]));
  const t = today();
  const st = await loadState(env, rows.map((r) => r.id), t, addDays(t, 1));
  const counts = new Map((await env.DB.prepare(
    `SELECT item_id, SUM(status='pending') pending, SUM(status='accepted' AND end_day >= ?) upcoming, SUM(status='completed') done,
            SUM(CASE WHEN status='completed' THEN total ELSE 0 END) earned
       FROM bookings WHERE owner_id = ? GROUP BY item_id`
  ).bind(t, user.id).all()).results.map((r) => [r.item_id, r]));
  const items = rows.map((r) => {
    const c = card(r, st.get(r.id), t), k = counts.get(r.id) || {};
    c.status = status.get(r.id);
    c.auto_promo = r.auto_promo; c.views = r.views;
    c.pending = k.pending || 0; c.upcoming = k.upcoming || 0; c.done = k.done || 0; c.earned = k.earned || 0;
    c.suggest_promo = c.status === "active" && c.free_tomorrow && !c.promo_tomorrow && r.price_day > 0;
    return c;
  });
  return json({ items, today: t, tomorrow: addDays(t, 1) });
}

export async function uploadPhoto(request, env, id) {
  const { item } = await ownedItem(request, env, id);
  const type = request.headers.get("content-type") || "";
  const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[type];
  if (!ext) fail(415, "bad_image");
  const photos = JSON.parse(item.photos || "[]");
  if (photos.length >= MAX_PHOTOS) fail(400, "too_many_photos");
  const buf = await request.arrayBuffer();
  if (buf.byteLength > 5 * 1024 * 1024) fail(413, "image_too_large");
  const key = `items/${id}/${uid(8)}.${ext}`;
  await env.PHOTOS.put(key, buf, { httpMetadata: { contentType: type } });
  photos.push(key);
  await env.DB.prepare("UPDATE items SET photos = ? WHERE id = ?").bind(JSON.stringify(photos), id).run();
  return json({ photos }, 201);
}

export async function updatePhotos(request, env, id) {
  const { item } = await ownedItem(request, env, id);
  const b = await body(request);
  const current = JSON.parse(item.photos || "[]");
  const next = (Array.isArray(b.photos) ? b.photos : []).filter((k) => current.includes(k));
  for (const k of current) if (!next.includes(k)) await env.PHOTOS.delete(k);
  await env.DB.prepare("UPDATE items SET photos = ? WHERE id = ?").bind(JSON.stringify(next), id).run();
  return json({ photos: next });
}

export async function servePhoto(env, key) {
  if (!/^(items|avatars)\/[a-z0-9]+\/[a-z0-9]+\.(jpg|png|webp)$/.test(key)) return new Response("Not found", { status: 404 });
  const obj = await env.PHOTOS.get(key);
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, {
    headers: { "content-type": obj.httpMetadata?.contentType || "image/jpeg", "cache-control": "public, max-age=31536000, immutable" },
  });
}

export async function publicUser(request, env, id) {
  const u = await env.DB.prepare("SELECT id, name, city, bio, avatar, created_at, id_status FROM users WHERE id = ?").bind(id).first();
  if (!u) fail(404, "not_found");
  const [reviews, stats] = await Promise.all([
    env.DB.prepare(`SELECT r.rating, r.comment, r.created_at, a.name AS author, i.title AS item,
                           CASE WHEN b.owner_id = r.target_id THEN 'owner' ELSE 'renter' END AS as_role FROM reviews r
                     JOIN users a ON a.id = r.author_id JOIN bookings b ON b.id = r.booking_id LEFT JOIN items i ON i.id = r.item_id
                    WHERE r.target_id = ? AND r.published = 1 ORDER BY r.created_at DESC LIMIT 40`).bind(id).all(),
    statsOf(env, id),
  ]);
  return json({
    user: { id: u.id, name: u.name.split(" ")[0], city: u.city, bio: u.bio, avatar: u.avatar, since: u.created_at, rating: stats.rating, reviews: stats.reviews, as_owner: stats.as_owner, as_renter: stats.as_renter, verified: u.id_status === "verified" },
    reviews: reviews.results.map((r) => ({ ...r, author: r.author.split(" ")[0] })),
  });
}

export async function favorites(request, env) {
  const user = await requireUser(request, env);
  const ids = (await env.DB.prepare("SELECT item_id FROM favorites WHERE user_id = ? ORDER BY created_at DESC").bind(user.id).all()).results.map((r) => r.item_id);
  if (!ids.length) return json({ items: [] });
  const rows = (await env.DB.prepare(`${LIST_SQL} WHERE i.id IN (${ids.map(() => "?").join(",")})`).bind(...ids).all()).results;
  const t = today();
  const st = await loadState(env, rows.map((r) => r.id), t, addDays(t, 1));
  const byId = new Map(rows.map((r) => [r.id, card(r, st.get(r.id), t)]));
  return json({ items: ids.map((i) => byId.get(i)).filter(Boolean) });
}
export async function setFavorite(request, env, id) {
  const user = await requireUser(request, env);
  if (request.method === "DELETE") await env.DB.prepare("DELETE FROM favorites WHERE user_id = ? AND item_id = ?").bind(user.id, id).run();
  else {
    if (!(await env.DB.prepare("SELECT 1 FROM items WHERE id = ?").bind(id).first())) fail(404, "not_found");
    await env.DB.prepare("INSERT OR IGNORE INTO favorites (user_id, item_id, created_at) VALUES (?,?,?)").bind(user.id, id, nowIso()).run();
  }
  return json({ ok: true });
}
