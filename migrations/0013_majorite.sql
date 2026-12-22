-- Yuniid est réservé aux personnes majeures.
-- birth_date : date de naissance (AAAA-MM-JJ), déclarée à l'inscription puis remplacée par celle lue sur la pièce
--              d'identité quand Stripe Identity l'a vérifiée (birth_verified = 1).
-- adult_certified_at : moment où le membre a certifié avoir 18 ans ou plus.
ALTER TABLE users ADD COLUMN birth_date TEXT;
ALTER TABLE users ADD COLUMN birth_verified INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN adult_certified_at TEXT;
