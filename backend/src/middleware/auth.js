import jwt from "jsonwebtoken";
import { config } from "../config/env.js";
import { User } from "../models/User.js";
import { HttpError, asyncHandler } from "../utils/httpError.js";

export function signToken(user) {
  return jwt.sign({ sub: String(user._id) }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

function readBearer(req) {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7).trim() : "";
}

async function userFromToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw new HttpError(401, "Your session has expired. Sign in again.");
  }
  const user = await User.findById(payload.sub);
  if (!user) throw new HttpError(401, "That account no longer exists.");
  return user;
}

// Rejects with 401 unless a valid token is sent. Attaches the user to req.user.
export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = readBearer(req);
  if (!token) throw new HttpError(401, "Sign in to continue.");
  req.user = await userFromToken(token);
  next();
});

// For public routes that behave differently when someone is signed in.
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = readBearer(req);
  if (token) req.user = await userFromToken(token);
  next();
});

// Authorization (what you may do), after authentication (who you are).
export const requireRole = (...allowed) => (req, _res, next) => {
  if (!req.user || !allowed.includes(req.user.accountType)) {
    return next(new HttpError(403, "Only a landlord or agent can post a vacant house."));
  }
  next();
};
