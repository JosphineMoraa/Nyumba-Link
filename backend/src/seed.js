// npm run seed  -> empties the database and loads the starter homes, reviews and posts.
// The data comes from the frontend's store.js seed (seed-data.json), so the API starts with the same content.
import bcrypt from "bcryptjs";
import { readFileSync } from "node:fs";
import mongoose from "mongoose";
import { connectDb } from "./config/db.js";
import { assertConfig, config } from "./config/env.js";
import { Listing } from "./models/Listing.js";
import { Post } from "./models/Post.js";
import { Review } from "./models/Review.js";
import { User } from "./models/User.js";

if (config.isProduction) {
  console.error("Refusing to seed in production: it deletes all data.");
  process.exit(1);
}

const data = JSON.parse(readFileSync(new URL("./seed-data.json", import.meta.url), "utf8"));

async function run() {
  assertConfig();
  await connectDb();
  await Promise.all([User.deleteMany({}), Listing.deleteMany({}), Review.deleteMany({}), Post.deleteMany({})]);

  // The seed uses readable ids like "usr-achieng". Give each a real ObjectId and rewrite references.
  const ids = new Map();
  const idFor = (oldId) => {
    if (!ids.has(oldId)) ids.set(oldId, new mongoose.Types.ObjectId());
    return ids.get(oldId);
  };
  const date = (value) => new Date(value);

  const users = await Promise.all(
    data.users.map(async (user) => ({
      _id: idFor(user.id),
      name: user.name,
      email: user.email,
      passwordHash: await bcrypt.hash(user.password, 10),
      accountType: user.accountType,
      phone: user.phone
    }))
  );
  await User.insertMany(users);

  await Listing.insertMany(
    data.listings.map(({ id, ownerId, createdAt, ...rest }) => ({
      ...rest,
      _id: idFor(id),
      ownerId: idFor(ownerId),
      createdAt: date(createdAt)
    }))
  );

  await Review.insertMany(
    data.reviews.map(({ id, listingId, userId, createdAt, ...rest }) => ({
      ...rest,
      _id: idFor(id),
      listingId: idFor(listingId),
      userId: idFor(userId),
      createdAt: date(createdAt)
    }))
  );

  await Post.insertMany(
    data.posts.map((post) => ({
      _id: idFor(post.id),
      userId: idFor(post.userId),
      author: post.author,
      type: post.type,
      title: post.title,
      body: post.body,
      createdAt: date(post.createdAt),
      comments: post.comments.map((comment) => ({
        _id: idFor(comment.id),
        userId: idFor(comment.userId),
        author: comment.author,
        body: comment.body,
        createdAt: date(comment.createdAt),
        replies: comment.replies.map((reply) => ({
          _id: idFor(reply.id),
          userId: idFor(reply.userId),
          author: reply.author,
          body: reply.body,
          createdAt: date(reply.createdAt)
        }))
      }))
    }))
  );

  console.log(`Seeded ${users.length} users, ${data.listings.length} listings, ${data.reviews.length} reviews, ${data.posts.length} posts.`);
  console.log("Demo logins: landlord@nyumbalink.test / hunter@nyumbalink.test / member@nyumbalink.test (passwords in seed-data.json).");
  await mongoose.disconnect();
}

run().catch(async (error) => {
  console.error("Seeding failed:", error.message);
  await mongoose.disconnect();
  process.exit(1);
});
