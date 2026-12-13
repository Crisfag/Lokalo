-- Paiement en ligne (Stripe : carte et Bancontact).
-- Le propriétaire ouvre un compte de virement Stripe ; la personne qui loue paie sur Stripe ;
-- Lokalo garde l'argent jusqu'à la fin de la location, puis le vire au propriétaire.
ALTER TABLE users ADD COLUMN stripe_account TEXT;
ALTER TABLE users ADD COLUMN payouts_ready INTEGER NOT NULL DEFAULT 0;

-- payment_status : none (paiement en main propre), due (à payer), paid, refunded, transferred
ALTER TABLE bookings ADD COLUMN pay_online INTEGER NOT NULL DEFAULT 0;
ALTER TABLE bookings ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'none';
ALTER TABLE bookings ADD COLUMN payment_due_at TEXT;
ALTER TABLE bookings ADD COLUMN checkout_id TEXT;
ALTER TABLE bookings ADD COLUMN payment_intent TEXT;
ALTER TABLE bookings ADD COLUMN charge_id TEXT;
ALTER TABLE bookings ADD COLUMN transfer_id TEXT;
ALTER TABLE bookings ADD COLUMN paid_at TEXT;

-- Chaque événement Stripe n'est traité qu'une fois.
CREATE TABLE stripe_events (id TEXT PRIMARY KEY, type TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE INDEX idx_bookings_payment ON bookings (payment_status, status);
