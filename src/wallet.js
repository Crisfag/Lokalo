// Cagnotte : les gains de location s'accumulent sur le compte Stripe du loueur (virements manuels).
// Lokalo ne garde pas cet argent : il est chez Stripe, au nom du loueur, qui peut :
// - le virer vers son compte bancaire en un clic (virement Stripe vers son IBAN) ;
// - payer une location avec (Lokalo prélève alors le montant sur son compte Stripe).
import { json, fail, uid, nowIso } from "./util.js";
import { requireUser } from "./auth.js";
import { notify } from "./notify.js";
import { stripe, stripeOn } from "./stripe.js";

const MIN_PAYOUT = 100; // 1 €
const eur = (list) => (list || []).filter((x) => x.currency === "eur").reduce((s, x) => s + x.amount, 0);

async function account(env, userId) {
  return env.DB.prepare("SELECT stripe_account, payouts_ready, wallet_manual FROM users WHERE id = ?").bind(userId).first();
}

// Comptes ouverts avant la cagnotte : on coupe les virements automatiques la première fois.
async function ensureManual(env, userId, row) {
  if (row.wallet_manual || !row.stripe_account) return;
  await stripe(env, "POST", `/v1/accounts/${row.stripe_account}`, { settings: { payouts: { schedule: { interval: "manual" } } } });
  await env.DB.prepare("UPDATE users SET wallet_manual = 1 WHERE id = ?").bind(userId).run();
}

export async function balanceOf(env, row) {
  const b = await stripe(env, "GET", "/v1/balance", null, null, row.stripe_account);
  return { available: Math.max(0, eur(b.available)), pending: Math.max(0, eur(b.pending)) };
}

// GET /api/me/wallet
export async function wallet(request, env) {
  const user = await requireUser(request, env);
  if (!stripeOn(env)) return json({ enabled: false });
  const row = await account(env, user.id);
  if (!row.stripe_account || !row.payouts_ready) return json({ enabled: true, ready: false });
  await ensureManual(env, user.id, row).catch((e) => console.error("wallet manual", e.message));
  const bal = await balanceOf(env, row);
  // Historique : gains reçus, locations payées avec la cagnotte, remboursements, virements vers la banque.
  const [earned, spent, payouts] = await Promise.all([
    env.DB.prepare(`SELECT b.id, b.total AS amount, b.updated_at AS at, i.title FROM bookings b JOIN items i ON i.id = b.item_id
      WHERE b.owner_id = ? AND b.payment_status = 'transferred' AND b.total > 0 ORDER BY b.updated_at DESC LIMIT 30`).bind(user.id).all(),
    env.DB.prepare(`SELECT b.id, b.total + b.fee AS amount, b.paid_at AS at, b.updated_at AS refunded_at, b.payment_status, i.title FROM bookings b JOIN items i ON i.id = b.item_id
      WHERE b.renter_id = ? AND b.paid_with = 'wallet' ORDER BY b.paid_at DESC LIMIT 30`).bind(user.id).all(),
    env.DB.prepare("SELECT id, amount, created_at AS at FROM payouts WHERE user_id = ? ORDER BY created_at DESC LIMIT 30").bind(user.id).all(),
  ]);
  const moves = [
    ...earned.results.map((r) => ({ kind: "earned", amount: r.amount, at: r.at, booking: r.id, title: r.title })),
    ...spent.results.map((r) => ({ kind: "spent", amount: -r.amount, at: r.at, booking: r.id, title: r.title })),
    ...spent.results.filter((r) => r.payment_status === "refunded").map((r) => ({ kind: "refund", amount: r.amount, at: r.refunded_at, booking: r.id, title: r.title })),
    ...payouts.results.map((r) => ({ kind: "payout", amount: -r.amount, at: r.at })),
  ].sort((a, b) => (b.at || "").localeCompare(a.at || "")).slice(0, 30);
  return json({ enabled: true, ready: true, ...bal, min_payout: MIN_PAYOUT, moves });
}

// POST /api/me/wallet/payout : toute la cagnotte disponible part vers le compte bancaire.
export async function payout(request, env) {
  if (!stripeOn(env)) fail(400, "payments_off");
  const user = await requireUser(request, env);
  const row = await account(env, user.id);
  if (!row.stripe_account || !row.payouts_ready) fail(400, "payouts_needed");
  await ensureManual(env, user.id, row);
  const { available } = await balanceOf(env, row);
  if (available < MIN_PAYOUT) fail(400, "wallet_empty");
  const id = uid();
  const p = await stripe(env, "POST", "/v1/payouts", {
    amount: available, currency: "eur", description: "Lokalo", metadata: { user_id: user.id, lokalo_id: id },
  }, `payout-${user.id}-${available}-${Math.floor(Date.now() / 60000)}`, row.stripe_account);
  await env.DB.prepare("INSERT OR IGNORE INTO payouts (id, user_id, amount, stripe_id, created_at) VALUES (?,?,?,?,?)")
    .bind(id, user.id, available, p.id, nowIso()).run();
  return json({ amount: available, arrival: p.arrival_date || null });
}

// POST /api/bookings/:id/pay-wallet : payer une réservation avec sa cagnotte.
export async function payWithWallet(request, env, id) {
  if (!stripeOn(env)) fail(400, "payments_off");
  const user = await requireUser(request, env);
  const b = await env.DB.prepare("SELECT b.*, i.title FROM bookings b JOIN items i ON i.id = b.item_id WHERE b.id = ?").bind(id).first();
  if (!b || b.renter_id !== user.id) fail(404, "not_found");
  if (b.status !== "accepted" || b.payment_status !== "due") fail(400, "not_allowed");
  if (b.payment_due_at && b.payment_due_at < nowIso()) fail(400, "payment_late");
  const row = await account(env, user.id);
  if (!row.stripe_account || !row.payouts_ready) fail(400, "payouts_needed");
  const amount = b.total + b.fee;
  const { available } = await balanceOf(env, row);
  if (available < amount) fail(400, "wallet_short");
  // Prélèvement sur le compte Stripe de la personne qui loue (« account debit »).
  const ch = await stripe(env, "POST", "/v1/charges", {
    amount, currency: "eur", source: row.stripe_account, description: `Lokalo ${b.id}`,
    transfer_group: `booking_${b.id}`, metadata: { booking_id: b.id, kind: "wallet" },
  }, `wallet-${b.id}`);
  const r = await env.DB.prepare(`UPDATE bookings SET payment_status = 'paid', paid_with = 'wallet', charge_id = ?, paid_at = ?, updated_at = ?
    WHERE id = ? AND payment_status = 'due' AND status = 'accepted'`).bind(ch.id, nowIso(), nowIso(), id).run();
  if (!r.meta || !r.meta.changes) {
    // Payée entre-temps par un autre moyen, ou expirée : l'argent retourne dans la cagnotte.
    await stripe(env, "POST", "/v1/transfers", { amount, currency: "eur", destination: row.stripe_account, metadata: { booking_id: b.id, kind: "refund" } }, `wallet-back-${b.id}`);
    fail(409, "not_allowed");
  }
  await notify(env, { userId: b.owner_id, kind: "paid", bookingId: id, actor: (user.name || "").split(" ")[0], item: b.title });
  return json({ paid: true, amount });
}
