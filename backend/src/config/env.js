import "dotenv/config";

// Read configuration once, in one place (Twelve-Factor: config lives in the environment).
const isTest = process.env.NODE_ENV === "test";

export const config = {
  env: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || "",
  jwtSecret: process.env.JWT_SECRET || (isTest ? "test-secret" : ""),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  clientOrigins: (process.env.CLIENT_ORIGIN || "http://localhost:8765,http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  isProduction: process.env.NODE_ENV === "production"
};

// Fail fast: a server with no JWT secret would sign tokens anyone can forge.
export function assertConfig() {
  const missing = [];
  if (!config.jwtSecret || config.jwtSecret === "change-me") missing.push("JWT_SECRET");
  if (!config.mongoUri) missing.push("MONGODB_URI");
  if (missing.length) {
    throw new Error("Missing or unsafe environment variables: " + missing.join(", ") + ". See .env.example.");
  }
}
