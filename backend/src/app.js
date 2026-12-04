import cors from "cors";
import express from "express";
import helmet from "helmet";
import { config } from "./config/env.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { HttpError } from "./utils/httpError.js";
import { requestLogger } from "./middleware/logger.js";
import authRoutes from "./routes/auth.js";
import listingRoutes from "./routes/listings.js";
import postRoutes from "./routes/posts.js";
import { reviewActions } from "./routes/reviews.js";
import statsRoutes from "./routes/stats.js";
import userRoutes from "./routes/users.js";

// The app is built here and started in server.js, so tests can import it without opening a port.
export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1); // Render/Railway sit behind a proxy; needed for correct rate limiting.

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        // No Origin header = curl, Postman or a same-origin request. Browsers always send one.
        if (!origin || config.clientOrigins.includes(origin)) return callback(null, true);
        callback(new HttpError(403, "This origin is not allowed by CORS."));
      },
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
      allowedHeaders: ["Content-Type", "Authorization"]
    })
  );
  // 5 MB: listing photos arrive as small base64 JPEGs (up to 3 per listing).
  app.use(express.json({ limit: "5mb" }));
  if (config.env !== "test") app.use(requestLogger);

  app.get("/api/health", (_req, res) => res.json({ ok: true, service: "nyumbalink-api", time: new Date().toISOString() }));

  app.use("/api/auth", authRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/listings", listingRoutes);
  app.use("/api/reviews", reviewActions);
  app.use("/api/posts", postRoutes);
  app.use("/api/stats", statsRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
