import { createApp } from "./app.js";
import { connectDb } from "./config/db.js";
import { assertConfig, config } from "./config/env.js";

async function start() {
  assertConfig();
  await connectDb();
  createApp().listen(config.port, () => {
    console.log(`NyumbaLink API listening on port ${config.port} (${config.env})`);
  });
}

start().catch((error) => {
  console.error("Could not start the server:", error.message);
  process.exit(1);
});
