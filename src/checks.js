// État des lieux en photos (comme pour une trottinette partagée).
// - Au retrait, la personne qui loue photographie l'objet, confirme qu'il fonctionne
//   et note les défauts déjà présents (griffure, coin abîmé…).
// - Au retour, le propriétaire peut faire de même pour comparer.
// Les photos sont privées : seules les deux personnes de la réservation les voient.
// Un état des lieux validé ne se modifie plus.
import { json, fail, body, uid, nowIso, today, addDays, str } from "./util.js";
import { requireUser } from "./auth.js";
import { notify } from "./notify.js";

const MAX = 6;
const KINDS = ["pickup", "return"];

async function load(request, env, id) {
  const user = await requireUser(request, env);
  const b = await env.DB.prepare("SELECT b.*, i.title FROM bookings b JOIN items i ON i.id = b.item_id WHERE b.id = ?").bind(id).first();
  if (!b || (b.owner_id !== user.id && b.renter_id !== user.id)) fail(404, "not_found");
  return { user, b, role: b.owner_id === user.id ? "owner" : "renter" };
}

// Qui peut faire quel état des lieux, et quand.
export function allowed(kind, role, b, t = today()) {
  if (kind === "pickup") {
    return role === "renter" && b.status === "accepted" && b.start_day <= t
      && b.payment_status !== "due" && b.deposit_status !== "card_needed";
  }
  if (kind === "return") {
    return role === "owner" && b.start_day <= t
      && (b.status === "accepted" || (b.status === "completed" && b.end_day >= addDays(t, -7)));
  }
  return false;
}

export async function reportsOf(env, bookingId) {
  const rows = (await env.DB.prepare("SELECT kind, author_id, ok, remarks, photos, created_at FROM condition_reports WHERE booking_id = ? ORDER BY created_at").bind(bookingId).all()).results;
  return rows.map((r) => ({ kind: r.kind, author_id: r.author_id, ok: !!r.ok, remarks: r.remarks, created_at: r.created_at,
    photos: JSON.parse(r.photos || "[]").map((k) => k.split("/").pop()) }));
}

async function done(env, id, kind) {
  return !!(await env.DB.prepare("SELECT 1 FROM condition_reports WHERE booking_id = ? AND kind = ?").bind(id, kind).first());
}

// POST /api/bookings/:id/checks/:kind/photo (image brute)
export async function uploadPhoto(request, env, id, kind) {
  const { b, role } = await load(request, env, id);
  if (!allowed(kind, role, b) || (await done(env, id, kind))) fail(400, "not_allowed");
  const type = request.headers.get("content-type") || "";
  const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[type];
  if (!ext) fail(415, "bad_image");
  const prefix = `checks/${id}/${kind}/`;
  const listed = await env.PHOTOS.list({ prefix, limit: 30 });
  if (listed.objects.length >= MAX * 3) fail(400, "too_many_photos");
  const buf = await request.arrayBuffer();
  if (buf.byteLength > 5 * 1024 * 1024) fail(413, "image_too_large");
  const file = `${uid(8)}.${ext}`;
  await env.PHOTOS.put(prefix + file, buf, { httpMetadata: { contentType: type } });
  return json({ photo: file }, 201);
}

// POST /api/bookings/:id/checks/:kind  { ok, remarks, photos: [fichiers] }
export async function submit(request, env, id, kind) {
  const { user, b, role } = await load(request, env, id);
  if (!allowed(kind, role, b)) fail(400, "not_allowed");
  if (await done(env, id, kind)) fail(409, "check_done");
  const d = await body(request);
  const prefix = `checks/${id}/${kind}/`;
  const files = [...new Set((Array.isArray(d.photos) ? d.photos : []).filter((f) => typeof f === "string" && /^[a-z0-9]+\.(jpg|png|webp)$/.test(f)))];
  if (!files.length) fail(400, "check_photo_needed");
  if (files.length > MAX) fail(400, "too_many_photos");
  for (const f of files) if (!(await env.PHOTOS.head(prefix + f))) fail(400, "bad_image");
  const ok = d.ok === true;
  const remarks = str(d.remarks, 1000);
  if (!ok && remarks.length < 5) fail(400, "check_remarks_needed");
  const r = await env.DB.prepare("INSERT OR IGNORE INTO condition_reports (id, booking_id, kind, author_id, ok, remarks, photos, created_at) VALUES (?,?,?,?,?,?,?,?)")
    .bind(uid(), id, kind, user.id, ok ? 1 : 0, remarks, JSON.stringify(files.map((f) => prefix + f)), nowIso()).run();
  if (!r.meta || !r.meta.changes) fail(409, "check_done");
  // Les photos envoyées puis retirées avant validation sont supprimées.
  const listed = await env.PHOTOS.list({ prefix, limit: 30 });
  for (const o of listed.objects) if (!files.includes(o.key.slice(prefix.length))) await env.PHOTOS.delete(o.key);
  await notify(env, { userId: role === "owner" ? b.renter_id : b.owner_id, kind: ok ? `check_${kind}` : `check_${kind}_issues`, bookingId: id, actor: user.name.split(" ")[0], item: b.title });
  return json({ kind, ok, remarks, photos: files }, 201);
}

// GET /api/bookings/:id/checks/:kind/:fichier : photo, pour les deux personnes de la réservation seulement.
export async function photo(request, env, id, kind, file) {
  await load(request, env, id);
  const obj = await env.PHOTOS.get(`checks/${id}/${kind}/${file}`);
  if (!obj) fail(404, "not_found");
  return new Response(obj.body, { headers: { "content-type": obj.httpMetadata?.contentType || "image/jpeg", "cache-control": "private, max-age=86400" } });
}

export { KINDS };
