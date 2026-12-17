-- État des lieux en photos, comme pour une trottinette partagée :
-- pickup : la personne qui loue photographie l'objet au retrait et confirme son état ;
-- return : le propriétaire photographie l'objet au retour.
CREATE TABLE condition_reports (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('pickup', 'return')),
  author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ok INTEGER NOT NULL,
  remarks TEXT NOT NULL DEFAULT '',
  photos TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  UNIQUE (booking_id, kind)
);
