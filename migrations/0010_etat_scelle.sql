-- État des lieux infalsifiable : heure d'envoi et empreinte SHA-256 de chaque photo,
-- plus un sceau qui couvre tout l'état des lieux (photos, état, remarques, auteur, heure).
ALTER TABLE condition_reports ADD COLUMN photo_meta TEXT NOT NULL DEFAULT '[]';
ALTER TABLE condition_reports ADD COLUMN seal TEXT;
