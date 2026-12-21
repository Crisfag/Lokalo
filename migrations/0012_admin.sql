-- Espace admin : rôle admin, provenance des inscriptions, dernière visite, mesure d'audience sans cookie.
ALTER TABLE users ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN signup_source TEXT;    -- Google, Facebook, Direct, utm_source…
ALTER TABLE users ADD COLUMN signup_ref TEXT;       -- site d'où vient la personne (nom de domaine seulement)
ALTER TABLE users ADD COLUMN signup_landing TEXT;   -- première page vue
ALTER TABLE users ADD COLUMN signup_campaign TEXT;  -- utm_campaign
ALTER TABLE users ADD COLUMN last_seen_at TEXT;
-- Pages vues. Aucun cookie, aucune adresse IP : « visitor » est une empreinte du jour, impossible à relier d'un jour à l'autre.
CREATE TABLE IF NOT EXISTS visits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  day TEXT NOT NULL,
  ts TEXT NOT NULL,
  visitor TEXT NOT NULL,
  path TEXT NOT NULL,
  source TEXT NOT NULL,
  medium TEXT,
  campaign TEXT,
  ref_host TEXT,
  device TEXT,
  country TEXT,
  lang TEXT,
  user_id TEXT
);
CREATE INDEX IF NOT EXISTS idx_visits_day ON visits(day);
CREATE INDEX IF NOT EXISTS idx_users_created ON users(created_at);
