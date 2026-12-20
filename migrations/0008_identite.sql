-- Vérification d'identité (Stripe Identity : pièce d'identité recto/verso + selfie en direct).
-- Stripe garde les documents et le selfie ; Yuniid garde seulement le résultat et le nom vérifié.
-- id_status : none (rien), paid (frais payés), processing (Stripe vérifie), requires_input (à refaire),
--             verified (vérifié), refused (moins de 18 ans ou trop d'essais).
ALTER TABLE users ADD COLUMN id_status TEXT NOT NULL DEFAULT 'none';
ALTER TABLE users ADD COLUMN id_session TEXT;
ALTER TABLE users ADD COLUMN id_fee_checkout TEXT;
ALTER TABLE users ADD COLUMN id_fee_paid_at TEXT;
ALTER TABLE users ADD COLUMN id_fee_amount INTEGER;
ALTER TABLE users ADD COLUMN id_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN id_error TEXT;
ALTER TABLE users ADD COLUMN id_name TEXT;
ALTER TABLE users ADD COLUMN id_verified_at TEXT;
