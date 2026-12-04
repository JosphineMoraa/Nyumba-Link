import mongoose from "mongoose";
import { applyJsonTransform } from "../utils/toJson.js";

const score = { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger };

const reviewSchema = new mongoose.Schema(
  {
    listingId: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    author: { type: String, required: true },
    water: score,
    security: score,
    condition: score,
    affordability: score,
    recommend: { type: Boolean, required: true },
    explanation: { type: String, required: true, trim: true, minlength: 8, maxlength: 600 },
    neighbourhoodNote: { type: String, required: true, trim: true, minlength: 8, maxlength: 600 },
    reported: { type: Boolean, default: false },
    reportedBy: { type: [mongoose.Schema.Types.ObjectId], default: [], select: false }
  },
  { timestamps: true }
);

// One review per person per home, enforced by the database and not only by the UI.
reviewSchema.index({ listingId: 1, userId: 1 }, { unique: true });

applyJsonTransform(reviewSchema, ["reportedBy"]);

export const Review = mongoose.model("Review", reviewSchema);
