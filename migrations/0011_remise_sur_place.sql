-- État des lieux fait sur place, au moment de la remise :
-- un code de remise affiché sur le téléphone de l'autre membre prouve que les deux sont ensemble.
ALTER TABLE bookings ADD COLUMN handover_code TEXT;
ALTER TABLE bookings ADD COLUMN handover_kind TEXT;
ALTER TABLE bookings ADD COLUMN handover_expires TEXT;
ALTER TABLE bookings ADD COLUMN handover_tries INTEGER NOT NULL DEFAULT 0;
-- witnessed : code de l'autre membre vérifié ; certified : le propriétaire certifie l'état au retour.
ALTER TABLE condition_reports ADD COLUMN witnessed INTEGER NOT NULL DEFAULT 0;
ALTER TABLE condition_reports ADD COLUMN certified INTEGER NOT NULL DEFAULT 0;
