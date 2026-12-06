import mongoose from "mongoose";

import { ENV } from "./env.js";

/**
 * Bounded connect attempt. Throws instead of exiting the process so the server
 * can stay up, answer /health and retry — a boot that silently never starts
 * listening is indistinguishable from a dead deployment to the browser.
 */
export const connectDB = async () => {
  if (!ENV.DB_URL) {
    throw new Error("DB_URL is not defined in environment variables");
  }

  const conn = await mongoose.connect(ENV.DB_URL, {
    serverSelectionTimeoutMS: 15000,
  });
  console.log("✅ Connected to MongoDB:", conn.connection.host);
  return conn;
};
