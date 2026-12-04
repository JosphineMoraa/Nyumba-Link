import { Router } from "express";
import { optionalAuth, requireAuth, requireRole } from "../middleware/auth.js";
import { validateId } from "../middleware/validateId.js";
import { Listing } from "../models/Listing.js";
import { Review } from "../models/Review.js";
import { User } from "../models/User.js";
import { HttpError, asyncHandler } from "../utils/httpError.js";
import { buildListingQuery, readPagination } from "../utils/listingQuery.js";
import { summarizeReviews } from "../utils/ratings.js";
import { cleanListing } from "../utils/validators.js";
import { listingReviews } from "./reviews.js";

const router = Router();

// Adds `rating` (or null) to each listing, using one query for the whole page.
async function withRatings(listings) {
  const ids = listings.map((listing) => listing._id);
  const reviews = await Review.find({ listingId: { $in: ids } });
  const byListing = new Map();
  reviews.forEach((review) => {
    const key = String(review.listingId);
    byListing.set(key, [...(byListing.get(key) || []), review]);
  });
  return listings.map((listing) => ({
    ...listing.toJSON(),
    rating: summarizeReviews(byListing.get(String(listing._id)) || [])
  }));
}

// GET /api/listings?q=&type=&area=&min=&max=&beds=&amenity=&sort=newest|lowest&page=&limit=
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { filter, sort } = buildListingQuery(req.query);
    const { page, limit, skip } = readPagination(req.query);
    const [rows, total] = await Promise.all([
      Listing.find(filter).sort(sort).skip(skip).limit(limit),
      Listing.countDocuments(filter)
    ]);
    res.json({
      ok: true,
      listings: await withRatings(rows),
      page,
      limit,
      total,
      pages: Math.max(1, Math.ceil(total / limit))
    });
  })
);

router.get(
  "/:id",
  validateId("id"),
  optionalAuth,
  asyncHandler(async (req, res) => {
    const listing = await Listing.findById(req.params.id);
    if (!listing) throw new HttpError(404, "That home is not on NyumbaLink.");
    const [owner, reviews] = await Promise.all([
      User.findById(listing.ownerId),
      Review.find({ listingId: listing._id })
    ]);
    // Contact details only when the lister chose to share them ("authorised contact").
    const sharesPhone = listing.showContact && listing.contactPhone;
    res.json({
      ok: true,
      listing: { ...listing.toJSON(), rating: summarizeReviews(reviews) },
      owner: {
        id: owner ? String(owner._id) : "",
        name: owner ? owner.name : "Lister",
        accountType: owner ? owner.accountType : "Community member",
        phone: sharesPhone ? listing.contactPhone : ""
      },
      reportedCount: reviews.filter((review) => review.reported).length
    });
  })
);

router.post(
  "/",
  requireAuth,
  requireRole("Landlord / agent"),
  asyncHandler(async (req, res) => {
    const { fields, error } = cleanListing(req.body);
    if (error) throw new HttpError(400, error);
    const listing = await Listing.create({ ...fields, ownerId: req.user._id });
    res.status(201).json({ ok: true, listing });
  })
);

async function findOwnedListing(req) {
  const listing = await Listing.findById(req.params.id);
  if (!listing) throw new HttpError(404, "Listing not found.");
  // Authorization: only the owner may change or delete their listing.
  if (String(listing.ownerId) !== String(req.user._id)) {
    throw new HttpError(403, "You can only update your own listing.");
  }
  return listing;
}

router.put(
  "/:id",
  validateId("id"),
  requireAuth,
  asyncHandler(async (req, res) => {
    const listing = await findOwnedListing(req);
    // Merge the changes over the current values, then validate the whole listing again.
    const merged = { ...listing.toJSON(), ...req.body };
    if (!Array.isArray(req.body.images)) merged.images = listing.images;
    const { fields, error } = cleanListing(merged);
    if (error) throw new HttpError(400, error);
    listing.set(fields);
    await listing.save();
    res.json({ ok: true, listing });
  })
);

// "Mark taken" / "Mark available" button on the List property page.
router.patch(
  "/:id/status",
  validateId("id"),
  requireAuth,
  asyncHandler(async (req, res) => {
    const listing = await findOwnedListing(req);
    if (!["Available", "Taken"].includes(req.body?.status)) {
      throw new HttpError(400, "Status must be Available or Taken.");
    }
    listing.status = req.body.status;
    await listing.save();
    res.json({ ok: true, listing });
  })
);

router.delete(
  "/:id",
  validateId("id"),
  requireAuth,
  asyncHandler(async (req, res) => {
    const listing = await findOwnedListing(req);
    await Review.deleteMany({ listingId: listing._id });
    await listing.deleteOne();
    res.json({ ok: true });
  })
);

// /api/listings/:listingId/reviews
router.use("/:listingId/reviews", validateId("listingId"), listingReviews);

export default router;
