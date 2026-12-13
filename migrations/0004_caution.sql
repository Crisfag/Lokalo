-- Caution bloquée sur la carte de la personne qui loue (option choisie par le propriétaire).
-- La carte est enregistrée chez Stripe, le montant est bloqué (pas débité) la veille de la location,
-- puis libéré au retour, ou retenu en partie si le propriétaire signale un dégât dans les 48 h.
ALTER TABLE items ADD COLUMN deposit_hold INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN stripe_customer TEXT;

-- deposit_status : none, card_needed, card_saved, held, failed, released, claimed
ALTER TABLE bookings ADD COLUMN deposit_hold INTEGER NOT NULL DEFAULT 0;
ALTER TABLE bookings ADD COLUMN deposit_status TEXT NOT NULL DEFAULT 'none';
ALTER TABLE bookings ADD COLUMN deposit_pm TEXT;
ALTER TABLE bookings ADD COLUMN deposit_setup_id TEXT;
ALTER TABLE bookings ADD COLUMN deposit_intent TEXT;
ALTER TABLE bookings ADD COLUMN deposit_held_at TEXT;
ALTER TABLE bookings ADD COLUMN deposit_release_at TEXT;
ALTER TABLE bookings ADD COLUMN deposit_claim INTEGER;
ALTER TABLE bookings ADD COLUMN deposit_claim_reason TEXT;
ALTER TABLE bookings ADD COLUMN deposit_transfer_id TEXT;
CREATE INDEX idx_bookings_deposit ON bookings (deposit_status, status);
