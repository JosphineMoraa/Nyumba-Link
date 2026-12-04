import bcrypt from "bcryptjs";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { requireAuth, signToken } from "../middleware/auth.js";
import { User } from "../models/User.js";
import { HttpError, asyncHandler } from "../utils/httpError.js";
import { cleanRegistration } from "../utils/validators.js";

const router = Router();

// Slows down password guessing. Disabled while running tests.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === "test" ? 1000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: "Too many attempts. Try again in a few minutes." }
});

router.post(
  "/register",
  authLimiter,
  asyncHandler(async (req, res) => {
    const { fields, error } = cleanRegistration(req.body);
    if (error) throw new HttpError(400, error);
    if (await User.exists({ email: fields.email })) {
      throw new HttpError(409, "That email is already registered. Sign in instead.");
    }
    const passwordHash = await bcrypt.hash(fields.password, 10);
    const user = await User.create({
      name: fields.name,
      email: fields.email,
      passwordHash,
      accountType: fields.accountType,
      phone: fields.phone
    });
    res.status(201).json({ ok: true, token: signToken(user), user });
  })
);

router.post(
  "/login",
  authLimiter,
  asyncHandler(async (req, res) => {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!email || !password) throw new HttpError(400, "Enter your email and password.");
    const user = await User.findOne({ email });
    // The same message for "no such email" and "wrong password" so attackers learn nothing.
    const matches = user ? await bcrypt.compare(password, user.passwordHash) : false;
    if (!matches) throw new HttpError(401, "No account matches that email and password.");
    res.json({ ok: true, token: signToken(user), user });
  })
);

// Who am I? The frontend calls this on page load to restore the session from its token.
router.get("/me", requireAuth, (req, res) => {
  res.json({ ok: true, user: req.user });
});

export default router;
