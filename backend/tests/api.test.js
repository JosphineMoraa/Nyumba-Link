// These tests run WITHOUT a database: they cover what is decided before MongoDB is touched.
import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";

process.env.NODE_ENV = "test";

let app;
beforeAll(async () => {
  const { createApp } = await import("../src/app.js");
  app = createApp();
});

describe("API basics", () => {
  it("answers the health check", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it("returns a JSON 404 for unknown routes", async () => {
    const res = await request(app).get("/api/nope");
    expect(res.status).toBe(404);
    expect(res.body.ok).toBe(false);
  });

  it("returns 400 for malformed JSON", async () => {
    const res = await request(app).post("/api/auth/login").set("Content-Type", "application/json").send("{bad");
    expect(res.status).toBe(400);
  });

  it("returns 404 for a malformed id instead of crashing", async () => {
    const res = await request(app).get("/api/listings/not-an-id");
    expect(res.status).toBe(404);
  });
});

describe("registration validation", () => {
  const valid = { name: "Test User", email: "test@example.com", password: "secret1", accountType: "House hunter" };

  it.each([
    [{ ...valid, name: "A" }, "name"],
    [{ ...valid, email: "nope" }, "valid email"],
    [{ ...valid, password: "123" }, "at least 6"],
    [{ ...valid, accountType: "Admin" }, "account type"]
  ])("rejects bad input %#", async (body, text) => {
    const res = await request(app).post("/api/auth/register").send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.toLowerCase()).toContain(text.toLowerCase());
  });
});

describe("authentication guard", () => {
  const protectedRoutes = [
    ["get", "/api/auth/me"],
    ["post", "/api/listings"],
    ["post", "/api/posts"],
    ["post", "/api/reviews/507f1f77bcf86cd799439011/report"],
    ["get", "/api/users/me/listings"],
    ["get", "/api/users/me/bookings"],
    ["post", "/api/listings/507f1f77bcf86cd799439011/bookings"],
    ["get", "/api/listings/507f1f77bcf86cd799439011/bookings/mine"]
  ];

  it.each(protectedRoutes)("%s %s needs a token", async (method, url) => {
    const res = await request(app)[method](url);
    expect(res.status).toBe(401);
  });

  it("rejects a token signed with the wrong secret", async () => {
    const token = jwt.sign({ sub: "507f1f77bcf86cd799439011" }, "some-other-secret");
    const res = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(401);
  });
});

describe("CORS", () => {
  it("allows a listed origin and blocks others", async () => {
    const ok = await request(app).get("/api/health").set("Origin", "http://localhost:5173");
    expect(ok.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    const blocked = await request(app).get("/api/health").set("Origin", "https://evil.example");
    expect(blocked.status).toBe(403);
    expect(blocked.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
