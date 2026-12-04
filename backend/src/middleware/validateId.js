import mongoose from "mongoose";
import { HttpError } from "../utils/httpError.js";

// router.get("/:id", validateId("id"), handler): a malformed id gets a clean 404, not a CastError.
export const validateId = (...names) => (req, _res, next) => {
  for (const name of names) {
    if (!mongoose.isValidObjectId(req.params[name])) return next(new HttpError(404, "Not found."));
  }
  next();
};
