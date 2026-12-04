import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { validateId } from "../middleware/validateId.js";
import { Post } from "../models/Post.js";
import { POST_TYPES } from "../constants.js";
import { HttpError, asyncHandler } from "../utils/httpError.js";
import { readPagination } from "../utils/listingQuery.js";
import { str } from "../utils/text.js";
import { cleanShortText } from "../utils/validators.js";

const router = Router();

function cleanPost(body = {}) {
  const type = str(body.type);
  const title = str(body.title);
  const text = str(body.body);
  let error = null;
  if (!POST_TYPES.includes(type)) error = "Choose what kind of post this is.";
  else if (title.length < 4) error = "Add a title.";
  else if (text.length < 12) error = "Write a little more so neighbours can answer.";
  return { fields: { type, title, body: text }, error };
}

async function findPost(id) {
  const post = await Post.findById(id);
  if (!post) throw new HttpError(404, "That post is no longer here.");
  return post;
}

// GET /api/posts?type=Question&page=1&limit=10  (newest first)
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const type = str(req.query.type);
    const filter = POST_TYPES.includes(type) ? { type } : {};
    const { page, limit, skip } = readPagination(req.query, { page: 1, limit: 20, maxLimit: 50 });
    const [posts, total] = await Promise.all([
      Post.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Post.countDocuments(filter)
    ]);
    res.json({ ok: true, posts, page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) });
  })
);

router.get(
  "/:id",
  validateId("id"),
  asyncHandler(async (req, res) => {
    res.json({ ok: true, post: await findPost(req.params.id) });
  })
);

router.post(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { fields, error } = cleanPost(req.body);
    if (error) throw new HttpError(400, error);
    const post = await Post.create({ ...fields, userId: req.user._id, author: req.user.name });
    res.status(201).json({ ok: true, post });
  })
);

// Authorization: you can edit or delete only your own post.
router.put(
  "/:id",
  validateId("id"),
  requireAuth,
  asyncHandler(async (req, res) => {
    const post = await findPost(req.params.id);
    if (String(post.userId) !== String(req.user._id)) throw new HttpError(403, "You can only edit your own post.");
    const { fields, error } = cleanPost({ ...post.toJSON(), ...req.body });
    if (error) throw new HttpError(400, error);
    post.set(fields);
    await post.save();
    res.json({ ok: true, post });
  })
);

router.delete(
  "/:id",
  validateId("id"),
  requireAuth,
  asyncHandler(async (req, res) => {
    const post = await findPost(req.params.id);
    if (String(post.userId) !== String(req.user._id)) throw new HttpError(403, "You can only delete your own post.");
    await post.deleteOne();
    res.json({ ok: true });
  })
);

router.post(
  "/:id/comments",
  validateId("id"),
  requireAuth,
  asyncHandler(async (req, res) => {
    const { body, error } = cleanShortText(req.body?.body, 2, "Write a comment first.");
    if (error) throw new HttpError(400, error);
    const post = await findPost(req.params.id);
    post.comments.push({ userId: req.user._id, author: req.user.name, body });
    await post.save();
    res.status(201).json({ ok: true, post });
  })
);

router.post(
  "/:id/comments/:commentId/replies",
  validateId("id", "commentId"),
  requireAuth,
  asyncHandler(async (req, res) => {
    const { body, error } = cleanShortText(req.body?.body, 2, "Write a reply first.");
    if (error) throw new HttpError(400, error);
    const post = await findPost(req.params.id);
    const comment = post.comments.id(req.params.commentId);
    if (!comment) throw new HttpError(404, "That comment is no longer here.");
    comment.replies.push({ userId: req.user._id, author: req.user.name, body });
    await post.save();
    res.status(201).json({ ok: true, post });
  })
);

// The comment's author or the post's owner may remove a comment.
router.delete(
  "/:id/comments/:commentId",
  validateId("id", "commentId"),
  requireAuth,
  asyncHandler(async (req, res) => {
    const post = await findPost(req.params.id);
    const comment = post.comments.id(req.params.commentId);
    if (!comment) throw new HttpError(404, "That comment is no longer here.");
    const mine = String(comment.userId) === String(req.user._id);
    const ownsPost = String(post.userId) === String(req.user._id);
    if (!mine && !ownsPost) throw new HttpError(403, "You can only remove your own comment.");
    comment.deleteOne();
    await post.save();
    res.json({ ok: true, post });
  })
);

export default router;
