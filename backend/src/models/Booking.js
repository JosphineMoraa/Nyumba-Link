import mongoose from "mongoose";
import { applyJsonTransform } from "../utils/toJson.js";

const bookingSchema = new mongoose.Schema(
  {
    listingId: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true },
    moveIn: { type: String, required: true, trim: true },
    note: { type: String, trim: true, maxlength: 400, default: "" },
    status: { type: String, enum: ["Requested"], default: "Requested" }
  },
  { timestamps: true }
);

bookingSchema.index({ listingId: 1, userId: 1 }, { unique: true });

applyJsonTransform(bookingSchema);

export const Booking = mongoose.model("Booking", bookingSchema);
