import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { validateId } from "../middleware/validateId.js";
import { Booking } from "../models/Booking.js";
import { Listing } from "../models/Listing.js";
import { Post } from "../models/Post.js";
import { Review } from "../models/Review.js";
import { HttpError, asyncHandler } from "../utils/httpError.js";

const router = Router();

router.get("/me", requireAuth, (req, res) => res.json({ ok: true, user: req.user }));

router.put(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : req.user.name;
    const phone = typeof req.body?.phone === "string" ? req.body.phone.trim() : req.user.phone;
    if (name.length < 2) throw new HttpError(400, "Enter the name you want on your posts.");
    if (phone.length > 20) throw new HttpError(400, "Use a phone number under 20 characters.");
    req.user.name = name;
    req.user.phone = phone;
    await req.user.save();
    res.json({ ok: true, user: req.user });
  })
);

// Account page: "Your listings" and "Your reviews".
router.get(
  "/me/listings",
  requireAuth,
  asyncHandler(async (req, res) => {
    const listings = await Listing.find({ ownerId: req.user._id }).sort({ createdAt: -1 });
    res.json({ ok: true, listings });
  })
);

router.get(
  "/me/reviews",
  requireAuth,
  asyncHandler(async (req, res) => {
    const reviews = await Review.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json({ ok: true, reviews });
  })
);

router.get(
  "/me/bookings",
  requireAuth,
  asyncHandler(async (req, res) => {
    const bookings = await Booking.find({ userId: req.user._id }).sort({ createdAt: -1 });
    const listings = await Listing.find({ _id: { $in: bookings.map((row) => row.listingId) } });
    const titles = new Map(listings.map((listing) => [String(listing._id), listing.title]));
    res.json({
      ok: true,
      bookings: bookings.map((booking) => ({
        ...booking.toJSON(),
        listingTitle: titles.get(String(booking.listingId)) || "Unit"
      }))
    });
  })
);

// Public: what has this neighbour posted?
router.get(
  "/:id/posts",
  validateId("id"),
  asyncHandler(async (req, res) => {
    const posts = await Post.find({ userId: req.params.id }).sort({ createdAt: -1 });
    res.json({ ok: true, posts });
  })
);

export default router;
