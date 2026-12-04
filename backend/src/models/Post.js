import mongoose from "mongoose";
import { POST_TYPES } from "../constants.js";
import { applyJsonTransform } from "../utils/toJson.js";

const replySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    author: { type: String, required: true },
    body: { type: String, required: true, trim: true, minlength: 2, maxlength: 600 }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const commentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    author: { type: String, required: true },
    body: { type: String, required: true, trim: true, minlength: 2, maxlength: 600 },
    replies: { type: [replySchema], default: [] }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const postSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    author: { type: String, required: true },
    type: { type: String, required: true, enum: POST_TYPES },
    title: { type: String, required: true, trim: true, minlength: 4, maxlength: 100 },
    body: { type: String, required: true, trim: true, minlength: 12, maxlength: 1000 },
    comments: { type: [commentSchema], default: [] }
  },
  { timestamps: true }
);

postSchema.index({ createdAt: -1 });

[replySchema, commentSchema, postSchema].forEach((schema) => applyJsonTransform(schema));

export const Post = mongoose.model("Post", postSchema);
