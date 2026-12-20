// État des lieux en photos (comme pour une trottinette partagée).
// - Au retrait, la personne qui loue photographie l'objet, confirme qu'il fonctionne
//   et note les défauts déjà présents (griffure, coin abîmé…).
// - Au retour, le propriétaire, et lui seul, photographie l'objet quand il le reprend.
// Chaque état des lieux ne peut être fait que par une seule personne : l'autre ne peut ni
// l'écrire, ni le modifier. Les photos sont prises en direct, horodatées par le serveur et
// scellées (empreinte SHA-256 de chaque photo + sceau de l'ensemble) : une fois validé,
// personne, pas même Yuniid, ne peut changer une photo ou un mot sans que le sceau le trahisse.
// Les photos sont privées : seules les deux personnes de la réservation les voient.
import { json, fail, body, uid, nowIso, today, addDays, str } from "./util.js";
import { requireUser } from "./auth.js";
import { notify } from "./notify.js";

const MAX = 6;
const KINDS = ["pickup", "return"];
// Le retour se constate quand l'objet revient : au plus tard 2 jours après la fin (comme la caution).
export const RETURN_DAYS = 2;

const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha256 = async (data) => hex(await crypto.subtle.digest("SHA-256", typeof data === "string" ? new TextEncoder().encode(data) : data));
// Le sceau couvre tout ce qui compte : si un seul élément change, il ne correspond plus.
const sealOf = (bookingId, kind, r) => sha256(JSON.stringify([bookingId, kind, r.author_id, r.ok ? 1 : 0, r.remarks, r.created_at, r.meta.map((m) => [m.f, m.at, m.sha])]));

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
      && (b.status === "accepted" || (b.status === "completed" && b.end_day >= addDays(t, -RETURN_DAYS)));
  }
  return false;
}

export async function reportsOf(env, bookingId) {
  const rows = (await env.DB.prepare("SELECT kind, author_id, ok, remarks, photos, photo_meta, seal, created_at FROM condition_reports WHERE booking_id = ? ORDER BY created_at").bind(bookingId).all()).results;
  return Promise.all(rows.map(async (r) => {
    const meta = JSON.parse(r.photo_meta || "[]");
    const intact = r.seal ? r.seal === (await sealOf(bookingId, r.kind, { ...r, meta })) : null;
    return { kind: r.kind, author_id: r.author_id, ok: !!r.ok, remarks: r.remarks, created_at: r.created_at,
      photos: JSON.parse(r.photos || "[]").map((k) => k.split("/").pop()),
      photo_times: meta.map((m) => m.at), seal: r.seal ? r.seal.slice(0, 12).toUpperCase() : null, intact };
  }));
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
  // Heure d'envoi et empreinte notées par le serveur, pas par le téléphone.
  await env.PHOTOS.put(prefix + file, buf, { httpMetadata: { contentType: type }, customMetadata: { at: nowIso(), sha: await sha256(buf) } });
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
  const meta = [];
  for (const f of files) {
    const h = await env.PHOTOS.head(prefix + f);
    if (!h) fail(400, "bad_image");
    const cm = h.customMetadata || {};
    meta.push({ f, at: cm.at || nowIso(), sha: cm.sha || "" });
  }
  const ok = d.ok === true;
  const remarks = str(d.remarks, 1000);
  if (!ok && remarks.length < 5) fail(400, "check_remarks_needed");
  const created_at = nowIso();
  const seal = await sealOf(id, kind, { author_id: user.id, ok, remarks, created_at, meta });
  const r = await env.DB.prepare("INSERT OR IGNORE INTO condition_reports (id, booking_id, kind, author_id, ok, remarks, photos, photo_meta, seal, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)")
    .bind(uid(), id, kind, user.id, ok ? 1 : 0, remarks, JSON.stringify(files.map((f) => prefix + f)), JSON.stringify(meta), seal, created_at).run();
  if (!r.meta || !r.meta.changes) fail(409, "check_done");
  // Les photos envoyées puis retirées avant validation sont supprimées.
  const listed = await env.PHOTOS.list({ prefix, limit: 30 });
  for (const o of listed.objects) if (!files.includes(o.key.slice(prefix.length))) await env.PHOTOS.delete(o.key);
  await notify(env, { userId: role === "owner" ? b.renter_id : b.owner_id, kind: ok ? `check_${kind}` : `check_${kind}_issues`, bookingId: id, actor: user.name.split(" ")[0], item: b.title });
  return json({ kind, ok, remarks, photos: files, seal: seal.slice(0, 12).toUpperCase() }, 201);
}

// GET /api/bookings/:id/checks/:kind/:fichier : photo, pour les deux personnes de la réservation seulement.
export async function photo(request, env, id, kind, file) {
  await load(request, env, id);
  const obj = await env.PHOTOS.get(`checks/${id}/${kind}/${file}`);
  if (!obj) fail(404, "not_found");
  return new Response(obj.body, { headers: { "content-type": obj.httpMetadata?.contentType || "image/jpeg", "cache-control": "private, max-age=86400" } });
}

export { KINDS };
