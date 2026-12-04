import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { validateId } from "../middleware/validateId.js";
import { Listing } from "../models/Listing.js";
import { Review } from "../models/Review.js";
import { HttpError, asyncHandler } from "../utils/httpError.js";
import { summarizeReviews } from "../utils/ratings.js";
import { cleanReview } from "../utils/validators.js";

// Mounted at /api/listings/:listingId/reviews
export const listingReviews = Router({ mergeParams: true });

listingReviews.get(
  "/",
  asyncHandler(async (req, res) => {
    const reviews = await Review.find({ listingId: req.params.listingId }).sort({ createdAt: -1 });
    res.json({ ok: true, reviews, rating: summarizeReviews(reviews) });
  })
);

listingReviews.post(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const listing = await Listing.findById(req.params.listingId);
    if (!listing) throw new HttpError(404, "That home is no longer listed.");
    if (String(listing.ownerId) === String(req.user._id)) {
      throw new HttpError(403, "You cannot review your own listing.");
    }
    if (await Review.exists({ listingId: listing._id, userId: req.user._id })) {
      throw new HttpError(409, "You have already reviewed this home.");
    }
    const { fields, error } = cleanReview(req.body);
    if (error) throw new HttpError(400, error);
    const review = await Review.create({
      ...fields,
      listingId: listing._id,
      userId: req.user._id,
      author: req.user.name
    });
    res.status(201).json({ ok: true, review });
  })
);

// Mounted at /api/reviews
export const reviewActions = Router();

reviewActions.post(
  "/:id/report",
  validateId("id"),
  requireAuth,
  asyncHandler(async (req, res) => {
    const review = await Review.findById(req.params.id);
    if (!review) throw new HttpError(404, "Review not found.");
    if (String(review.userId) === String(req.user._id)) {
      throw new HttpError(403, "You cannot report your own review.");
    }
    // A listing owner could otherwise hide every bad review of their own home.
    const listing = await Listing.findById(review.listingId);
    if (listing && String(listing.ownerId) === String(req.user._id)) {
      throw new HttpError(403, "The lister cannot report reviews of their own home.");
    }
    review.reported = true;
    review.reportedBy = [...new Set([...(review.reportedBy || []).map(String), String(req.user._id)])];
    await review.save();
    res.json({ ok: true });
  })
);
