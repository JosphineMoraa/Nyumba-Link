import { RATING_KEYS } from "../constants.js";

// Pure function (no database), so it is easy to unit test with Vitest.
// Mirrors Nyumba.ratingFor() in the frontend: reported reviews are left out of the score.
export function summarizeReviews(reviews) {
  const counted = reviews.filter((review) => !review.reported);
  if (!counted.length) return null;
  const scores = {};
  RATING_KEYS.forEach((key) => {
    scores[key] = counted.reduce((sum, review) => sum + Number(review[key]), 0) / counted.length;
  });
  const average = RATING_KEYS.reduce((sum, key) => sum + scores[key], 0) / RATING_KEYS.length;
  return {
    average,
    count: counted.length,
    recommended: counted.filter((review) => review.recommend).length,
    scores
  };
}
