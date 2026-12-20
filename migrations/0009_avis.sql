-- Avis croisés après la location (loueur ↔ locataire), comme sur les grandes plateformes :
-- chacun a 48 h après la fin de la location pour laisser son avis ; les deux avis restent cachés
-- jusqu'à ce que les deux soient publiés, ou que le délai soit passé (published = 1).
ALTER TABLE reviews ADD COLUMN published INTEGER NOT NULL DEFAULT 0;
UPDATE reviews SET published = 1;
CREATE INDEX IF NOT EXISTS idx_reviews_booking ON reviews(booking_id);
-- Demande d'avis envoyée à la fin de la location, puis rappel le dernier jour.
ALTER TABLE bookings ADD COLUMN review_asked_at TEXT;
ALTER TABLE bookings ADD COLUMN review_reminded_at TEXT;
UPDATE bookings SET review_asked_at = updated_at, review_reminded_at = updated_at WHERE status = 'completed';
