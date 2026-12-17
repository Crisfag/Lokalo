-- Période de disponibilité choisie par le loueur : rien après cette date (NULL = sans limite).
ALTER TABLE items ADD COLUMN available_until TEXT;
