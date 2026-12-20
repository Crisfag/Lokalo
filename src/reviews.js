// Avis croisés après la location : le locataire note le loueur, le loueur note le locataire.
// Chacun a jusqu'à 48 h après la fin de la location (REVIEW_DAYS jours après le dernier jour).
// Les deux avis restent cachés jusqu'à ce que les deux soient laissés, ou que le délai soit passé :
// personne ne peut répondre à un mauvais avis par vengeance.
import { addDays } from "./util.js";

export const REVIEW_DAYS = 2;
export const reviewUntil = (endDay) => addDays(endDay, REVIEW_DAYS);

// Notes publiées d'un membre : comme loueur, comme locataire, et en tout.
export async function statsOf(env, userId) {
  const s = await env.DB.prepare(
    `SELECT ROUND(AVG(CASE WHEN b.owner_id = ?1 THEN r.rating END), 1) AS ro, COUNT(CASE WHEN b.owner_id = ?1 THEN 1 END) AS no,
            ROUND(AVG(CASE WHEN b.renter_id = ?1 THEN r.rating END), 1) AS rr, COUNT(CASE WHEN b.renter_id = ?1 THEN 1 END) AS nr,
            ROUND(AVG(r.rating), 1) AS ra, COUNT(*) AS n
       FROM reviews r JOIN bookings b ON b.id = r.booking_id
      WHERE r.target_id = ?1 AND r.published = 1`
  ).bind(userId).first();
  return {
    rating: s.ra, reviews: s.n,
    as_owner: { rating: s.ro, reviews: s.no },
    as_renter: { rating: s.rr, reviews: s.nr },
  };
}
