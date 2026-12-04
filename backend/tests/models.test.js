// Schema checks that need no database: validate() and toJSON() work on in-memory documents.
import mongoose from "mongoose";
import { describe, expect, it } from "vitest";
import { Listing } from "../src/models/Listing.js";
import { Post } from "../src/models/Post.js";
import { Review } from "../src/models/Review.js";
import { User } from "../src/models/User.js";

const oid = () => new mongoose.Types.ObjectId();

describe("models", () => {
  it("never exposes the password hash", () => {
    const user = new User({ name: "Test", email: "T@Example.com", passwordHash: "hash", accountType: "House hunter" });
    const json = user.toJSON();
    expect(json.passwordHash).toBeUndefined();
    expect(json.email).toBe("t@example.com");
    expect(json.id).toBeTypeOf("string");
    expect(json._id).toBeUndefined();
  });

  it("rejects a review score outside 1 to 5", async () => {
    const review = new Review({
      listingId: oid(), userId: oid(), author: "A", water: 6, security: 3, condition: 3, affordability: 3,
      recommend: true, explanation: "long enough text", neighbourhoodNote: "long enough text"
    });
    await expect(review.validate()).rejects.toThrow();
  });

  it("rejects more than 3 photos and unknown categories", async () => {
    const base = {
      ownerId: oid(), title: "Nice home", description: "A description that is long enough.", rent: 1000,
      location: "Here", neighbourhood: "Umoja", category: "Bedsitter"
    };
    await expect(new Listing({ ...base, images: ["a", "b", "c", "d"] }).validate()).rejects.toThrow();
    await expect(new Listing({ ...base, category: "Castle" }).validate()).rejects.toThrow();
    await expect(new Listing(base).validate()).resolves.toBeUndefined();
  });

  it("serialises nested comments and replies with plain ids", () => {
    const post = new Post({
      userId: oid(), author: "A", type: "Question", title: "A title", body: "A body long enough",
      comments: [{ userId: oid(), author: "B", body: "hi there", replies: [{ userId: oid(), author: "C", body: "reply" }] }]
    });
    const json = JSON.parse(JSON.stringify(post.toJSON()));
    expect(json.id).toBeTypeOf("string");
    expect(json.comments[0].id).toBeTypeOf("string");
    expect(json.comments[0]._id).toBeUndefined();
    expect(json.comments[0].replies[0].id).toBeTypeOf("string");
    expect(json.__v).toBeUndefined();
  });
});
