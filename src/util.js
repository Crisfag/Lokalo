// Aides communes : réponses HTTP, identifiants, dates (heure de Bruxelles), prix.

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });
}

export class HttpError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}
export const fail = (status, code) => { throw new HttpError(status, code); };

export async function body(request) {
  if (!(request.headers.get("content-type") || "").includes("application/json")) fail(415, "json_required");
  try { return await request.json(); } catch { fail(400, "bad_json"); }
}

export function uid(bytes = 12) {
  const a = crypto.getRandomValues(new Uint8Array(bytes));
  return [...a].map((b) => b.toString(36).padStart(2, "0")).join("").slice(0, bytes * 2);
}

export const nowIso = () => new Date().toISOString();

export function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels" }).format(new Date());
}
export function addDays(day, n) {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function isDay(s) { return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s)); }
export function dayRange(start, end) {
  const out = [];
  for (let d = start; d <= end && out.length < 400; d = addDays(d, 1)) out.push(d);
  return out;
}

export function str(v, max = 200) { return typeof v === "string" ? v.trim().slice(0, max) : ""; }
export function int(v, min, max, def = min) {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
}

// Pourcentage de remise d'un jour : la plus forte entre une promo posée et la
// promo automatique de dernière minute (aujourd'hui et demain).
export function percentFor(item, day, promos, t = today()) {
  let p = 0;
  for (const pr of promos) if (pr.start_day <= day && day <= pr.end_day) p = Math.max(p, pr.percent);
  if (item.auto_promo > 0 && (day === t || day === addDays(t, 1))) p = Math.max(p, item.auto_promo);
  return p;
}

// Devis : remise de promo par jour, puis remise longue durée sur le sous-total,
// puis frais de service ajoutés au prix payé par le locataire.
export function longDiscount(item, n) {
  if (n >= 7 && item.discount_7d) return item.discount_7d;
  if (n >= 3 && item.discount_3d) return item.discount_3d;
  return 0;
}
export function quote(item, start, end, promos, feePercent = 0) {
  const t = today();
  const days = dayRange(start, end).map((day) => {
    const percent = percentFor(item, day, promos, t);
    const price = Math.round(item.price_day * (100 - percent) / 100);
    return { day, percent, price };
  });
  const full = item.price_day * days.length;
  const afterPromos = days.reduce((s, d) => s + d.price, 0);
  const long_percent = longDiscount(item, days.length);
  const total = Math.round(afterPromos * (100 - long_percent) / 100);
  const byPercent = Math.round(total * feePercent / 100);
  const floor = feePercent > 0 && total > 0 ? minServiceFee(total) : 0;
  const fee = Math.max(byPercent, floor);
  return {
    days, full, total, discount: full - total, promo_discount: full - afterPromos,
    long_percent, long_discount: afterPromos - total, fee, fee_percent: feePercent, fee_min: fee > byPercent, to_pay: total + fee, deposit: item.deposit,
  };
}

// Frais de service minimum : ils couvrent au moins 150 % des frais Stripe d'un paiement par carte
// européenne standard (1,5 % + 0,25 €), calculés sur le montant payé (location + frais).
// Ex. : location de 5 € → 0,50 € au lieu de 0,35 €. Au-delà d'environ 8 €, les 7 % suffisent.
export const STRIPE_FIXED = 25, STRIPE_RATE = 0.015, FEE_COVER = 1.5;
export const minServiceFee = (total) => Math.ceil((FEE_COVER * (STRIPE_FIXED + STRIPE_RATE * total)) / (1 - FEE_COVER * STRIPE_RATE));

export const feePercent = (env) => Math.max(0, Math.min(20, Number(env.FEE_PERCENT || 0)));
