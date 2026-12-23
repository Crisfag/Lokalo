// Comptes et sessions : mot de passe dérivé par PBKDF2, session en cookie HttpOnly.
import { sourceOf } from "./admin.js";
import { identityOf, idRequired, feeNow, checkAdult } from "./identity.js";
import { REVIEW_DAYS } from "./reviews.js";
import { json, fail, body, uid, nowIso, str, today, addDays } from "./util.js";
import { sendEmail } from "./notify.js";

const COOKIE = "lk_session";
const SESSION_DAYS = 60;

async function hash(password, saltHex) {
  const salt = Uint8Array.from(saltHex.match(/../g).map((h) => parseInt(h, 16)));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" }, key, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

function cookie(token, maxAge) {
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

export async function currentUser(request, env) {
  const m = (request.headers.get("cookie") || "").match(new RegExp(`${COOKIE}=([a-z0-9]+)`));
  if (!m) return null;
  return env.DB.prepare(
    `SELECT u.id, u.email, u.name, u.city, u.postal_code, u.phone, u.bio, u.lang, u.avatar, u.email_notifications, u.payouts_ready, u.id_status, u.created_at, u.is_admin, u.last_seen_at, u.birth_date
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token = ? AND s.expires_at > ?`
  ).bind(m[1], nowIso()).first();
}

export async function requireUser(request, env) {
  const u = await currentUser(request, env);
  if (!u) fail(401, "login_required");
  // Dernière visite (au plus une écriture toutes les 10 minutes).
  if (!u.last_seen_at || u.last_seen_at < new Date(Date.now() - 600e3).toISOString()) {
    const w = env.DB.prepare("UPDATE users SET last_seen_at = ? WHERE id = ?").bind(nowIso(), u.id).run();
    if (env.ctx) env.ctx.waitUntil(w.catch(() => {})); else await w.catch(() => {});
  }
  return u;
}

async function openSession(env, userId) {
  const token = uid(24);
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
  await env.DB.prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)").bind(token, userId, expires).run();
  return cookie(token, SESSION_DAYS * 86400);
}

const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);

// Provenance d'une inscription (première visite de la personne, gardée par le navigateur le temps de la session).
function signupOrigin(b, request) {
  const o = b.origin && typeof b.origin === "object" ? b.origin : {};
  const ref = (() => { try { return new URL(o.ref).hostname.replace(/^www\./, ""); } catch { return ""; } })();
  const self = new URL(request.url).hostname.replace(/^www\./, "");
  return [sourceOf(o.utm_source, ref, self), ref && ref !== self ? ref.slice(0, 80) : null, str(o.landing, 200) || null, str(o.utm_campaign, 60) || null];
}

export async function signup(request, env) {
  const b = await body(request);
  const email = str(b.email, 160).toLowerCase();
  const password = typeof b.password === "string" ? b.password : "";
  const name = str(b.name, 60);
  if (!emailOk(email)) fail(400, "bad_email");
  if (password.length < 8) fail(400, "weak_password");
  if (!name) fail(400, "name_required");
  const birth = checkAdult(b);
  if (await env.DB.prepare("SELECT 1 FROM users WHERE email = ?").bind(email).first()) fail(409, "email_taken");
  const salt = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, "0")).join("");
  const id = uid();
  await env.DB.prepare(
    "INSERT INTO users (id, email, pass_hash, pass_salt, name, city, postal_code, lang, created_at, last_seen_at, signup_source, signup_ref, signup_landing, signup_campaign, birth_date, adult_certified_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
  ).bind(id, email, await hash(password, salt), salt, name, str(b.city, 60), str(b.postal_code, 4),
    ["fr", "nl", "en"].includes(b.lang) ? b.lang : "fr", nowIso(), nowIso(), ...signupOrigin(b, request), birth, nowIso()).run();
  return json({ ok: true }, 201, { "set-cookie": await openSession(env, id) });
}

export async function login(request, env) {
  const b = await body(request);
  const email = str(b.email, 160).toLowerCase();
  const u = await env.DB.prepare("SELECT id, pass_hash, pass_salt FROM users WHERE email = ?").bind(email).first();
  if (!u || !safeEqual(await hash(String(b.password || ""), u.pass_salt), u.pass_hash)) fail(401, "bad_credentials");
  await env.DB.prepare("DELETE FROM sessions WHERE user_id = ? AND expires_at < ?").bind(u.id, nowIso()).run();
  return json({ ok: true }, 200, { "set-cookie": await openSession(env, u.id) });
}

export async function logout(request, env) {
  const m = (request.headers.get("cookie") || "").match(new RegExp(`${COOKIE}=([a-z0-9]+)`));
  if (m) await env.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(m[1]).run();
  return json({ ok: true }, 200, { "set-cookie": cookie("", 0) });
}

export async function me(request, env) {
  const u = await currentUser(request, env);
  if (!u) return json({ user: null, identity: { required: idRequired(env), ...(await feeNow(env)) } });
  if (!u.last_seen_at || u.last_seen_at < new Date(Date.now() - 600e3).toISOString()) await env.DB.prepare("UPDATE users SET last_seen_at = ? WHERE id = ?").bind(nowIso(), u.id).run();
  u.is_admin = !!u.is_admin;
  const [pending, unread, notif, favs, toReview] = await Promise.all([
    env.DB.prepare("SELECT COUNT(*) n FROM bookings WHERE owner_id = ? AND status = 'pending'").bind(u.id).first(),
    env.DB.prepare(
      `SELECT COUNT(*) n FROM messages m JOIN bookings b ON b.id = m.booking_id
        WHERE (b.owner_id = ?1 OR b.renter_id = ?1) AND m.sender_id != ?1 AND m.read_at IS NULL`
    ).bind(u.id).first(),
    env.DB.prepare("SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND read_at IS NULL").bind(u.id).first(),
    env.DB.prepare("SELECT item_id FROM favorites WHERE user_id = ?").bind(u.id).all(),
    // Avis à laisser : locations terminées depuis moins de 48 h, sans avis de ma part.
    env.DB.prepare(`SELECT COUNT(*) n FROM bookings b WHERE (b.owner_id = ?1 OR b.renter_id = ?1) AND b.status = 'completed' AND b.end_day >= ?2
                     AND NOT EXISTS (SELECT 1 FROM reviews v WHERE v.booking_id = b.id AND v.author_id = ?1)`).bind(u.id, addDays(today(), -REVIEW_DAYS)).first(),
  ]);
  const idr = await env.DB.prepare("SELECT id_status, id_fee_paid_at, id_fee_amount, id_attempts, id_error, id_name, id_verified_at, birth_date, birth_verified FROM users WHERE id = ?").bind(u.id).first();
  return json({ user: u, identity: identityOf(env, idr, await feeNow(env)), pending: pending.n, unread: unread.n, notifications: notif.n, favorites: favs.results.map((f) => f.item_id), to_review: toReview.n });
}

export async function updateMe(request, env) {
  const u = await requireUser(request, env);
  const b = await body(request);
  const name = str(b.name, 60) || u.name;
  await env.DB.prepare("UPDATE users SET name=?, city=?, postal_code=?, phone=?, bio=?, lang=?, email_notifications=? WHERE id=?")
    .bind(name, str(b.city, 60), str(b.postal_code, 4), str(b.phone, 30), str(b.bio, 600),
      ["fr", "nl", "en"].includes(b.lang) ? b.lang : u.lang, b.email_notifications === false ? 0 : 1, u.id).run();
  return json({ ok: true });
}

const newSalt = () => [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, "0")).join("");

export async function changePassword(request, env) {
  const u = await requireUser(request, env);
  const b = await body(request);
  const row = await env.DB.prepare("SELECT pass_hash, pass_salt FROM users WHERE id = ?").bind(u.id).first();
  if (!safeEqual(await hash(String(b.current || ""), row.pass_salt), row.pass_hash)) fail(401, "bad_credentials");
  if (typeof b.password !== "string" || b.password.length < 8) fail(400, "weak_password");
  const salt = newSalt();
  await env.DB.prepare("UPDATE users SET pass_hash = ?, pass_salt = ? WHERE id = ?").bind(await hash(b.password, salt), salt, u.id).run();
  return json({ ok: true });
}

// Mot de passe oublié : répond toujours pareil pour ne pas révéler quelles adresses existent.
export async function forgot(request, env) {
  const b = await body(request);
  const u = await env.DB.prepare("SELECT id, email, lang FROM users WHERE email = ?").bind(str(b.email, 160).toLowerCase()).first();
  if (u) {
    const token = uid(24);
    await env.DB.prepare("DELETE FROM password_resets WHERE user_id = ?").bind(u.id).run();
    await env.DB.prepare("INSERT INTO password_resets (token, user_id, expires_at) VALUES (?, ?, ?)")
      .bind(token, u.id, new Date(Date.now() + 3600e3).toISOString()).run();
    const origin = env.PUBLIC_ORIGIN || new URL(request.url).origin;
    const job = sendEmail(env, u.email, u.lang, "reset", {}, `${origin}/#/nouveau-mot-de-passe?token=${token}`).catch((e) => console.error(e));
    if (env.ctx) env.ctx.waitUntil(job); else await job;
  }
  return json({ ok: true, email_enabled: !!(env.RESEND_API_KEY && env.EMAIL_FROM) });
}

export async function reset(request, env) {
  const b = await body(request);
  const row = await env.DB.prepare("SELECT user_id FROM password_resets WHERE token = ? AND expires_at > ?").bind(str(b.token, 64), nowIso()).first();
  if (!row) fail(400, "bad_token");
  if (typeof b.password !== "string" || b.password.length < 8) fail(400, "weak_password");
  const salt = newSalt();
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET pass_hash = ?, pass_salt = ? WHERE id = ?").bind(await hash(b.password, salt), salt, row.user_id),
    env.DB.prepare("DELETE FROM password_resets WHERE user_id = ?").bind(row.user_id),
    env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(row.user_id),
  ]);
  return json({ ok: true }, 200, { "set-cookie": await openSession(env, row.user_id) });
}

export async function uploadAvatar(request, env) {
  const u = await requireUser(request, env);
  const type = request.headers.get("content-type") || "";
  const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[type];
  if (!ext) fail(415, "bad_image");
  const buf = await request.arrayBuffer();
  if (buf.byteLength > 2 * 1024 * 1024) fail(413, "image_too_large");
  const key = `avatars/${u.id}/${uid(8)}.${ext}`;
  await env.PHOTOS.put(key, buf, { httpMetadata: { contentType: type } });
  if (u.avatar) await env.PHOTOS.delete(u.avatar);
  // Photos d'état des lieux des locations de ce membre (privées, supprimées avec les locations).
  const bks = (await env.DB.prepare("SELECT id FROM bookings WHERE owner_id = ?1 OR renter_id = ?1").bind(u.id).all()).results;
  for (const bk of bks) {
    const list = await env.PHOTOS.list({ prefix: `checks/${bk.id}/` });
    for (const o of list.objects) await env.PHOTOS.delete(o.key);
  }
  await env.DB.prepare("UPDATE users SET avatar = ? WHERE id = ?").bind(key, u.id).run();
  return json({ avatar: key });
}

export async function notifications(request, env) {
  const u = await requireUser(request, env);
  const rows = (await env.DB.prepare("SELECT id, kind, booking_id, actor, item_title, read_at, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 40").bind(u.id).all()).results;
  return json({ notifications: rows });
}
export async function readNotifications(request, env) {
  const u = await requireUser(request, env);
  await env.DB.prepare("UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL").bind(nowIso(), u.id).run();
  return json({ ok: true });
}

export async function deleteAccount(request, env) {
  const u = await requireUser(request, env);
  const b = await body(request);
  const row = await env.DB.prepare("SELECT pass_hash, pass_salt FROM users WHERE id = ?").bind(u.id).first();
  if (!safeEqual(await hash(String(b.password || ""), row.pass_salt), row.pass_hash)) fail(401, "bad_credentials");
  const active = await env.DB.prepare("SELECT COUNT(*) n FROM bookings WHERE (owner_id = ?1 OR renter_id = ?1) AND status IN ('pending','accepted')").bind(u.id).first();
  if (active.n) fail(409, "has_bookings");
  const items = (await env.DB.prepare("SELECT photos FROM items WHERE owner_id = ?").bind(u.id).all()).results;
  for (const it of items) for (const k of JSON.parse(it.photos || "[]")) await env.PHOTOS.delete(k);
  if (u.avatar) await env.PHOTOS.delete(u.avatar);
  // Photos d'état des lieux des locations de ce membre (privées, supprimées avec les locations).
  const bks = (await env.DB.prepare("SELECT id FROM bookings WHERE owner_id = ?1 OR renter_id = ?1").bind(u.id).all()).results;
  for (const bk of bks) {
    const list = await env.PHOTOS.list({ prefix: `checks/${bk.id}/` });
    for (const o of list.objects) await env.PHOTOS.delete(o.key);
  }
  await env.DB.prepare("DELETE FROM users WHERE id = ?").bind(u.id).run();
  return json({ ok: true }, 200, { "set-cookie": cookie("", 0) });
}
