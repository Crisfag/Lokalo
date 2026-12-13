-- Favoris, notifications, photo de profil, remises longue durée, frais de service, mot de passe oublié.
ALTER TABLE users ADD COLUMN avatar TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN email_notifications INTEGER NOT NULL DEFAULT 1;
ALTER TABLE items ADD COLUMN discount_3d INTEGER NOT NULL DEFAULT 0;   -- % dès 3 jours
ALTER TABLE items ADD COLUMN discount_7d INTEGER NOT NULL DEFAULT 0;   -- % dès 7 jours
ALTER TABLE items ADD COLUMN views INTEGER NOT NULL DEFAULT 0;
ALTER TABLE bookings ADD COLUMN fee INTEGER NOT NULL DEFAULT 0;        -- frais de service payés par le locataire

CREATE TABLE IF NOT EXISTS favorites (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, item_id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,           -- request | accepted | declined | cancelled | message | review | completed
  booking_id TEXT,
  actor TEXT NOT NULL DEFAULT '',
  item_title TEXT NOT NULL DEFAULT '',
  read_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at);

CREATE TABLE IF NOT EXISTS password_resets (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);
