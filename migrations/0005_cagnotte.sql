-- Cagnotte : les gains de location restent sur le compte Stripe du loueur (virements manuels).
-- Le loueur vire sa cagnotte vers sa banque quand il veut, ou paie une location avec.
ALTER TABLE users ADD COLUMN wallet_manual INTEGER NOT NULL DEFAULT 0;
-- paid_with : card (Bancontact ou carte) ou wallet (cagnotte)
ALTER TABLE bookings ADD COLUMN paid_with TEXT;
CREATE TABLE payouts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  stripe_id TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX idx_payouts_user ON payouts (user_id, created_at);
