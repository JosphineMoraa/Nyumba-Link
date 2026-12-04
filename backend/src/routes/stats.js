import { Router } from "express";
import { Listing } from "../models/Listing.js";
import { Post } from "../models/Post.js";
import { Review } from "../models/Review.js";
import { asyncHandler } from "../utils/httpError.js";

const router = Router();

// Numbers for the home page stat band and the category tiles.
router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const [homes, reviews, posts, areas, byCategory] = await Promise.all([
      Listing.countDocuments(),
      Review.countDocuments(),
      Post.countDocuments(),
      Listing.distinct("neighbourhood"),
      Listing.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }])
    ]);
    const categories = {};
    byCategory.forEach((row) => { categories[row._id] = row.count; });
    res.json({ ok: true, stats: { homes, areas: areas.length, reviews, posts, categories } });
  })
);

export default router;
