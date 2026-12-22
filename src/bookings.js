// Réservations : à l'avance ou en dernière minute, validation, messages, avis.
import { json, fail, body, uid, nowIso, today, addDays, isDay, dayRange, str, int, quote } from "./util.js";
import { ownerOnline, onlinePercent, paymentDeadline, refundBooking, processTransfers, stripeOn } from "./stripe.js";
import { notify } from "./notify.js";
import { cancelDeposit, processDeposits } from "./deposit.js";
import { requireUser } from "./auth.js";
import { requireVerified } from "./identity.js";
import { reportsOf, allowed as checkAllowed, activeCode } from "./checks.js";
import { isAvailable, promosOf } from "./items.js";
import { REVIEW_DAYS, reviewUntil, statsOf } from "./reviews.js";

// Les locations terminées passent en « completed », les demandes jamais traitées en « expired ».
async function housekeeping(env) {
  const t = today();
  // Réservations confirmées jamais payées (ou sans carte pour la caution) dans le délai : libérées.
  const late = (await env.DB.prepare(
    "SELECT * FROM bookings WHERE status='accepted' AND (payment_status='due' OR deposit_status='card_needed') AND payment_due_at < ? LIMIT 25"
  ).bind(nowIso()).all()).results;
  for (const b of late) {
    await env.DB.prepare("UPDATE bookings SET status='expired', updated_at=? WHERE id=?").bind(nowIso(), b.id).run();
    if (b.payment_status === "paid") await refundBooking(env, b).catch((e) => console.error("refund", b.id, e.message));
  }
  await env.DB.batch([
    env.DB.prepare("UPDATE bookings SET status='completed', updated_at=? WHERE status='accepted' AND end_day < ?").bind(nowIso(), t),
    env.DB.prepare("UPDATE bookings SET status='expired', updated_at=? WHERE status='pending' AND start_day < ?").bind(nowIso(), t),
  ]);
  await reviewHousekeeping(env, t);
  if (stripeOn(env) && env.ctx) env.ctx.waitUntil(Promise.all([processTransfers(env), processDeposits(env)]).catch((e) => console.error(e)));
}
export { housekeeping };

// Avis : demande aux deux membres à la fin de la location, rappel le dernier jour, publication à la fin du délai.
async function reviewHousekeeping(env, t) {
  const first = (n) => (n || "").split(" ")[0];
  const SEL = `SELECT b.id, b.owner_id, b.renter_id, i.title, o.name AS owner_name, r.name AS renter_name,
      (SELECT COUNT(*) FROM reviews v WHERE v.booking_id = b.id AND v.author_id = b.owner_id) AS owner_done,
      (SELECT COUNT(*) FROM reviews v WHERE v.booking_id = b.id AND v.author_id = b.renter_id) AS renter_done
    FROM bookings b JOIN items i ON i.id = b.item_id JOIN users o ON o.id = b.owner_id JOIN users r ON r.id = b.renter_id`;
  const ask = (await env.DB.prepare(`${SEL} WHERE b.status = 'completed' AND b.review_asked_at IS NULL AND b.end_day >= ? LIMIT 25`).bind(addDays(t, -REVIEW_DAYS)).all()).results;
  for (const b of ask) {
    const r = await env.DB.prepare("UPDATE bookings SET review_asked_at = ? WHERE id = ? AND review_asked_at IS NULL").bind(nowIso(), b.id).run();
    if (!r.meta.changes) continue;
    if (!b.owner_done) await notify(env, { userId: b.owner_id, kind: "review_request", bookingId: b.id, actor: first(b.renter_name), item: b.title });
    if (!b.renter_done) await notify(env, { userId: b.renter_id, kind: "review_request", bookingId: b.id, actor: first(b.owner_name), item: b.title });
  }
  const last = (await env.DB.prepare(`${SEL} WHERE b.status = 'completed' AND b.review_reminded_at IS NULL AND b.review_asked_at IS NOT NULL AND b.end_day = ? LIMIT 25`).bind(addDays(t, -REVIEW_DAYS)).all()).results;
  for (const b of last) {
    const r = await env.DB.prepare("UPDATE bookings SET review_reminded_at = ? WHERE id = ? AND review_reminded_at IS NULL").bind(nowIso(), b.id).run();
    if (!r.meta.changes) continue;
    if (!b.owner_done) await notify(env, { userId: b.owner_id, kind: "review_reminder", bookingId: b.id, actor: first(b.renter_name), item: b.title });
    if (!b.renter_done) await notify(env, { userId: b.renter_id, kind: "review_reminder", bookingId: b.id, actor: first(b.owner_name), item: b.title });
  }
  // Délai passé : l'avis laissé par un seul des deux est publié.
  const due = (await env.DB.prepare(
    `SELECT v.id, v.target_id, v.booking_id, a.name AS author, i.title FROM reviews v JOIN bookings b ON b.id = v.booking_id
       JOIN users a ON a.id = v.author_id LEFT JOIN items i ON i.id = v.item_id
      WHERE v.published = 0 AND b.end_day < ? LIMIT 50`
  ).bind(addDays(t, -REVIEW_DAYS)).all()).results;
  for (const v of due) {
    const r = await env.DB.prepare("UPDATE reviews SET published = 1 WHERE id = ? AND published = 0").bind(v.id).run();
    if (r.meta.changes) await notify(env, { userId: v.target_id, kind: "review", bookingId: v.booking_id, actor: first(v.author), item: v.title || "" });
  }
}

export async function create(request, env) {
  const user = await requireUser(request, env);
  const res = await createOne(env, user, await body(request));
  return json(res, 201);
}

// Panier : plusieurs demandes d'un coup ; chaque ligne réussit ou échoue seule.
export async function batch(request, env) {
  const user = await requireUser(request, env);
  const b = await body(request);
  const lines = (Array.isArray(b.lines) ? b.lines : []).slice(0, 20);
  if (!lines.length) fail(400, "empty");
  const results = [];
  for (const line of lines) {
    try { results.push({ item_id: line.item_id, ...(await createOne(env, user, line)) }); }
    catch (e) { results.push({ item_id: line.item_id, error: e.code || "server_error" }); }
  }
  return json({ results }, 201);
}

async function createOne(env, user, b) {
  requireVerified(env, user);
  const item = await env.DB.prepare("SELECT * FROM items WHERE id = ?").bind(str(b.item_id, 40)).first();
  if (!item || item.status !== "active") fail(404, "not_found");
  if (item.owner_id === user.id) fail(400, "own_item");
  // Le propriétaire aussi doit avoir un compte certifié (réservation instantanée comprise).
  const owner = await env.DB.prepare("SELECT birth_date, id_status FROM users WHERE id = ?").bind(item.owner_id).first();
  try { requireVerified(env, owner || {}); } catch { fail(409, "owner_unverified"); }
  const t = today();
  const start = b.start_day, end = b.end_day || b.start_day;
  if (!isDay(start) || !isDay(end) || end < start || start < t || start > addDays(t, 365)) fail(400, "bad_dates");
  const days = dayRange(start, end).length;
  if (days > 60) fail(400, "too_long");
  const lastMinute = start <= addDays(t, 1);
  if (start === t && !item.last_minute) fail(400, "no_last_minute");
  if (days < item.min_days && !lastMinute) fail(400, "min_days");
  if (!(await isAvailable(env, item.id, start, end))) fail(409, "unavailable");
  const dup = await env.DB.prepare("SELECT 1 FROM bookings WHERE item_id=? AND renter_id=? AND status='pending' AND start_day<=? AND end_day>=?")
    .bind(item.id, user.id, end, start).first();
  if (dup) fail(409, "already_requested");

  const online = (await ownerOnline(env, item.owner_id)) && item.price_day > 0;
  const q = quote(item, start, end, await promosOf(env, item.id), onlinePercent(env, online));
  const id = uid(10), now = nowIso();
  const status = item.instant_book ? "accepted" : "pending";
  // Paiement en ligne : à régler dès que la réservation est acceptée.
  const payStatus = online ? (status === "accepted" ? "due" : "none") : "none";
  const due = online && status === "accepted" ? paymentDeadline(start) : null;
  // Caution bloquée par carte : seulement si le propriétaire l'a choisie et que l'objet se paie en ligne.
  const hold = online && item.deposit_hold && item.deposit > 0 ? 1 : 0;
  const depStatus = hold && status === "accepted" ? "card_needed" : "none";
  const stmts = [env.DB.prepare(
    `INSERT INTO bookings (id, item_id, renter_id, owner_id, start_day, end_day, days, total, discount, fee, deposit, last_minute, status, created_at, updated_at, pay_online, payment_status, payment_due_at, deposit_hold, deposit_status)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).bind(id, item.id, user.id, item.owner_id, start, end, days, q.total, q.discount, q.fee, q.deposit, lastMinute ? 1 : 0, status, now, now, online ? 1 : 0, payStatus, due, hold, depStatus)];
  const msg = str(b.message, 1500);
  if (msg) stmts.push(env.DB.prepare("INSERT INTO messages (id, booking_id, sender_id, body, created_at) VALUES (?,?,?,?,?)").bind(uid(10), id, user.id, msg, now));
  await env.DB.batch(stmts);
  await notify(env, { userId: item.owner_id, kind: status === "accepted" ? "accepted" : "request", bookingId: id, actor: user.name.split(" ")[0], item: item.title });
  return { id, status, payment_status: payStatus, to_pay: q.to_pay, deposit_status: depStatus };
}

const LIST = `SELECT b.*, i.title AS item_title, i.photos AS item_photos, i.city AS item_city,
  o.name AS owner_name, r.name AS renter_name, o.avatar AS owner_avatar, r.avatar AS renter_avatar,
  (SELECT COUNT(*) FROM messages m WHERE m.booking_id = b.id AND m.sender_id != ?1 AND m.read_at IS NULL) AS unread,
  (SELECT COUNT(*) FROM condition_reports c WHERE c.booking_id = b.id AND c.kind = 'pickup') AS pickup_done,
  (SELECT COUNT(*) FROM reviews v WHERE v.booking_id = b.id AND v.author_id = ?1) AS my_reviewed
  FROM bookings b JOIN items i ON i.id = b.item_id JOIN users o ON o.id = b.owner_id JOIN users r ON r.id = b.renter_id`;

function shape(b) {
  let photo = null;
  try { photo = JSON.parse(b.item_photos)[0] || null; } catch {}
  const { item_photos, deposit_pm, deposit_setup_id, deposit_intent, deposit_transfer_id, checkout_id, payment_intent, charge_id, transfer_id, handover_code, handover_kind, handover_expires, handover_tries, ...rest } = b;
  const review_until = reviewUntil(b.end_day);
  return { ...rest, item_photo: photo, owner_name: b.owner_name.split(" ")[0], renter_name: b.renter_name.split(" ")[0],
    review_until, can_review: b.status === "completed" && !b.my_reviewed && today() <= review_until };
}

export async function list(request, env) {
  const user = await requireUser(request, env);
  await housekeeping(env);
  const role = new URL(request.url).searchParams.get("role") === "owner" ? "owner_id" : "renter_id";
  const rows = (await env.DB.prepare(`${LIST} WHERE b.${role} = ?1 ORDER BY
      CASE b.status WHEN 'pending' THEN 0 WHEN 'accepted' THEN 1 ELSE 2 END, b.start_day DESC LIMIT 200`).bind(user.id).all()).results;
  return json({ bookings: rows.map(shape) });
}

async function participant(request, env, id) {
  const user = await requireUser(request, env);
  const b = await env.DB.prepare("SELECT * FROM bookings WHERE id = ?").bind(id).first();
  if (!b || (b.owner_id !== user.id && b.renter_id !== user.id)) fail(404, "not_found");
  return { user, b, role: b.owner_id === user.id ? "owner" : "renter" };
}

export async function get(request, env, id) {
  await housekeeping(env);
  const { user, role } = await participant(request, env, id);
  const b = await env.DB.prepare(`${LIST} WHERE b.id = ?2`).bind(user.id, id).first();
  const otherId = role === "owner" ? b.renter_id : b.owner_id;
  // Téléphone (seulement si le membre l'a mis dans son profil) : une fois la réservation acceptée et, si elle se paie en ligne, payée.
  // L'adresse e-mail n'est jamais montrée à l'autre membre : on passe par la messagerie de Yuniid.
  const confirmed = ["accepted", "completed"].includes(b.status) && b.payment_status !== "due" && b.deposit_status !== "card_needed";
  const [other, messages, myReview, theirReview, checks] = await Promise.all([
    env.DB.prepare("SELECT id, name, city, phone, avatar, id_status, id_name FROM users WHERE id = ?").bind(otherId).first(),
    env.DB.prepare("SELECT id, sender_id, body, created_at FROM messages WHERE booking_id = ? ORDER BY created_at").bind(id).all(),
    env.DB.prepare("SELECT rating, comment FROM reviews WHERE booking_id = ? AND author_id = ?").bind(id, user.id).first(),
    env.DB.prepare("SELECT rating, comment, published FROM reviews WHERE booking_id = ? AND author_id = ?").bind(id, otherId).first(),
    reportsOf(env, id),
  ]);
  await env.DB.prepare("UPDATE messages SET read_at = ? WHERE booking_id = ? AND sender_id != ? AND read_at IS NULL").bind(nowIso(), id, user.id).run();
  return json({
    booking: shape(b), role, today: today(),
    // Nom vérifié par Stripe Identity : montré seulement au propriétaire, une fois la location confirmée.
    other: { id: other.id, name: other.name, city: other.city, avatar: other.avatar, phone: confirmed ? other.phone || null : null,
      // Note de l'autre membre dans son rôle ici : comme locataire si je suis le loueur, et inversement.
      stats: (await statsOf(env, other.id))[role === "owner" ? "as_renter" : "as_owner"],
      verified: other.id_status === "verified", verified_name: role === "owner" && confirmed && other.id_status === "verified" ? other.id_name || null : null },
    messages: messages.results, my_review: myReview,
    // Avis de l'autre membre : visible seulement une fois publié (les deux avis laissés, ou délai passé).
    their_review: theirReview && theirReview.published ? { rating: theirReview.rating, comment: theirReview.comment } : null,
    their_review_waiting: !!(theirReview && !theirReview.published),
    checks, can_check: { pickup: checkAllowed("pickup", role, b) && !checks.some((c) => c.kind === "pickup"), return: checkAllowed("return", role, b) && !checks.some((c) => c.kind === "return") },
    // Code de remise à montrer sur place : le propriétaire au retrait, la personne qui loue au retour.
    can_code: {
      pickup: role === "owner" && checkAllowed("pickup", "renter", b) && !checks.some((c) => c.kind === "pickup"),
      return: role === "renter" && checkAllowed("return", "owner", b) && !checks.some((c) => c.kind === "return"),
    },
    my_code: activeCode(b, role),
  });
}

export async function action(request, env, id) {
  const { user, b, role } = await participant(request, env, id);
  const item = await env.DB.prepare("SELECT title FROM items WHERE id = ?").bind(b.item_id).first();
  const tell = (kind) => notify(env, { userId: role === "owner" ? b.renter_id : b.owner_id, kind, bookingId: id, actor: user.name.split(" ")[0], item: item?.title || "" });
  const a = (await body(request)).action;
  const now = nowIso();
  const set = (s) => env.DB.prepare("UPDATE bookings SET status = ?, updated_at = ? WHERE id = ?").bind(s, now, id).run();
  if (a === "accept" || a === "decline") {
    if (role !== "owner" || b.status !== "pending") fail(400, "not_allowed");
    if (a === "accept") requireVerified(env, user);
    if (a === "decline") { await set("declined"); await tell("declined"); return json({ status: "declined" }); }
    if (!(await isAvailable(env, b.item_id, b.start_day, b.end_day))) fail(409, "unavailable");
    await set("accepted");
    if (b.pay_online) await env.DB.prepare("UPDATE bookings SET payment_status='due', payment_due_at=?, deposit_status=CASE WHEN deposit_hold=1 THEN 'card_needed' ELSE deposit_status END WHERE id=?").bind(paymentDeadline(b.start_day), id).run();
    // Les autres demandes sur les mêmes jours ne peuvent plus aboutir.
    await env.DB.prepare("UPDATE bookings SET status='declined', updated_at=? WHERE item_id=? AND status='pending' AND id != ? AND start_day <= ? AND end_day >= ?")
      .bind(now, b.item_id, id, b.end_day, b.start_day).run();
    await tell("accepted");
    return json({ status: "accepted" });
  }
  if (a === "cancel") {
    if (!["pending", "accepted"].includes(b.status)) fail(400, "not_allowed");
    if (b.status === "pending" && role !== "renter") fail(400, "not_allowed");
    // Objet remis (état des lieux de remise fait) : l'annulation n'est plus possible.
    if (await env.DB.prepare("SELECT 1 FROM condition_reports WHERE booking_id = ? AND kind = 'pickup'").bind(id).first()) fail(400, "picked_up");
    await set("cancelled");
    // Déjà payé : remboursement complet (frais compris).
    const refunded = await refundBooking(env, b);
    if (!refunded && b.payment_status === "due") await env.DB.prepare("UPDATE bookings SET payment_status='none' WHERE id=?").bind(id).run();
    await cancelDeposit(env, b).catch((e) => console.error("deposit cancel", id, e.message));
    await tell("cancelled");
    return json({ status: "cancelled", refunded });
  }
  // Le retour se confirme par l'état des lieux du propriétaire, sur place (voir checks.js).
  if (a === "complete") fail(400, "return_check_needed");
  fail(400, "bad_action");
}

export async function message(request, env, id) {
  const { user, b } = await participant(request, env, id);
  const text = str((await body(request)).body, 1500);
  if (!text) fail(400, "empty");
  const recent = await env.DB.prepare("SELECT COUNT(*) n FROM messages WHERE sender_id = ? AND created_at > ?")
    .bind(user.id, new Date(Date.now() - 60000).toISOString()).first();
  if (recent.n >= 10) fail(429, "slow_down");
  await env.DB.prepare("INSERT INTO messages (id, booking_id, sender_id, body, created_at) VALUES (?,?,?,?,?)").bind(uid(10), b.id, user.id, text, nowIso()).run();
  const item = await env.DB.prepare("SELECT title FROM items WHERE id = ?").bind(b.item_id).first();
  await notify(env, { userId: b.owner_id === user.id ? b.renter_id : b.owner_id, kind: "message", bookingId: b.id, actor: user.name.split(" ")[0], item: item?.title || "" });
  return json({ ok: true }, 201);
}

export async function review(request, env, id) {
  const { user, b, role } = await participant(request, env, id);
  if (b.status !== "completed") fail(400, "not_completed");
  if (today() > reviewUntil(b.end_day)) fail(400, "review_closed");
  const v = await body(request);
  const rating = int(v.rating, 1, 5, 0);
  if (!rating) fail(400, "bad_rating");
  const target = role === "owner" ? b.renter_id : b.owner_id;
  const res = await env.DB.prepare(
    "INSERT OR IGNORE INTO reviews (id, booking_id, item_id, author_id, target_id, rating, comment, created_at) VALUES (?,?,?,?,?,?,?,?)"
  ).bind(uid(10), id, b.item_id, user.id, target, rating, str(v.comment, 1000), nowIso()).run();
  if (!res.meta.changes) fail(409, "already_reviewed");
  const item = await env.DB.prepare("SELECT title FROM items WHERE id = ?").bind(b.item_id).first();
  // Les deux avis sont laissés : ils sont publiés ensemble. Sinon, l'autre membre est invité à laisser le sien.
  const both = await env.DB.prepare("SELECT 1 FROM reviews WHERE booking_id = ? AND author_id = ?").bind(id, target).first();
  if (both) await env.DB.prepare("UPDATE reviews SET published = 1 WHERE booking_id = ?").bind(id).run();
  await notify(env, { userId: target, kind: both ? "review" : "review_waiting", bookingId: id, actor: user.name.split(" ")[0], item: item?.title || "" });
  return json({ ok: true }, 201);
}

// Boîte de réception : une conversation par réservation, la plus récente d'abord.
export async function inbox(request, env) {
  const user = await requireUser(request, env);
  const rows = (await env.DB.prepare(
    `SELECT b.id, b.status, b.start_day, b.end_day, b.owner_id, i.title AS item_title, i.photos AS item_photos,
            CASE WHEN b.owner_id = ?1 THEN r.name ELSE o.name END AS other_name,
            CASE WHEN b.owner_id = ?1 THEN r.avatar ELSE o.avatar END AS other_avatar,
            m.body AS last_body, m.sender_id AS last_sender, m.created_at AS last_at,
            (SELECT COUNT(*) FROM messages x WHERE x.booking_id = b.id AND x.sender_id != ?1 AND x.read_at IS NULL) AS unread
       FROM bookings b JOIN items i ON i.id = b.item_id JOIN users o ON o.id = b.owner_id JOIN users r ON r.id = b.renter_id
       JOIN messages m ON m.id = (SELECT id FROM messages WHERE booking_id = b.id ORDER BY created_at DESC LIMIT 1)
      WHERE b.owner_id = ?1 OR b.renter_id = ?1
      ORDER BY m.created_at DESC LIMIT 100`
  ).bind(user.id).all()).results;
  return json({ threads: rows.map((t) => { let p = null; try { p = JSON.parse(t.item_photos)[0] || null; } catch {} const { item_photos, ...x } = t; return { ...x, item_photo: p, other_name: t.other_name.split(" ")[0] }; }) });
}
