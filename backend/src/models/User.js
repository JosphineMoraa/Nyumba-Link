import mongoose from "mongoose";
import { ACCOUNT_TYPES } from "../constants.js";
import { applyJsonTransform } from "../utils/toJson.js";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Only the bcrypt hash is stored. The plain password is never saved or returned.
    passwordHash: { type: String, required: true },
    accountType: { type: String, required: true, enum: ACCOUNT_TYPES },
    phone: { type: String, trim: true, maxlength: 20, default: "" }
  },
  { timestamps: true }
);

applyJsonTransform(userSchema, ["passwordHash"]);

export const User = mongoose.model("User", userSchema);
