import mongoose from "mongoose";
import { AMENITIES, CATEGORIES, LISTING_STATUSES } from "../constants.js";
import { applyJsonTransform } from "../utils/toJson.js";

const listingSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, minlength: 4, maxlength: 80 },
    description: { type: String, required: true, trim: true, minlength: 20, maxlength: 800 },
    rent: { type: Number, required: true, min: 1 },
    location: { type: String, required: true, trim: true, maxlength: 120 },
    neighbourhood: { type: String, required: true, trim: true },
    category: { type: String, required: true, enum: CATEGORIES },
    bedrooms: { type: Number, default: 0, min: 0, max: 20 },
    bathrooms: { type: Number, default: 1, min: 0, max: 20 },
    amenities: { type: [{ type: String, enum: AMENITIES }], default: [] },
    // The frontend resizes photos to small JPEG data URLs, so they are stored as strings.
    images: {
      type: [String],
      default: [],
      validate: [(list) => list.length <= 3, "A listing can have at most 3 photos."]
    },
    status: { type: String, enum: LISTING_STATUSES, default: "Available" },
    showContact: { type: Boolean, default: false },
    contactPhone: { type: String, trim: true, maxlength: 20, default: "" }
  },
  { timestamps: true }
);

listingSchema.index({ rent: 1 });
listingSchema.index({ neighbourhood: 1, category: 1 });

// Keep the frontend's `createdAt` / `updatedAt` as ISO strings via the default JSON date handling.
applyJsonTransform(listingSchema);

export const Listing = mongoose.model("Listing", listingSchema);
