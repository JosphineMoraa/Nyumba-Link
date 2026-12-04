import { HttpError } from "../utils/httpError.js";

export function notFound(req, _res, next) {
  next(new HttpError(404, `No route for ${req.method} ${req.originalUrl}`));
}

// The last middleware. Every error ends up here and leaves as { ok: false, error }.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ ok: false, error: "The request body is not valid JSON." });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ ok: false, error: "That request is too large. Try fewer or smaller photos." });
  }
  if (err.name === "ValidationError") {
    const first = Object.values(err.errors || {})[0];
    return res.status(400).json({ ok: false, error: first ? first.message : "Some fields are not valid." });
  }
  if (err.name === "CastError") {
    return res.status(400).json({ ok: false, error: "One of the values has the wrong format." });
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0];
    const message = field === "email" ? "That email is already registered. Sign in instead." : "That already exists.";
    return res.status(409).json({ ok: false, error: message });
  }
  if (err instanceof HttpError) {
    return res.status(err.status).json({ ok: false, error: err.message });
  }
  console.error(err);
  res.status(500).json({ ok: false, error: "Something went wrong on our side. Try again." });
}
