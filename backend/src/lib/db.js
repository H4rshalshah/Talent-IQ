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

  // Surface the cluster host on failure. The bare driver error (`querySrv
  // ENOTFOUND ...`) does not say which env var is at fault, which makes a
  // deleted/stale Atlas cluster look like an application bug.
  const host = (() => {
    try {
      return new URL(ENV.DB_URL.replace(/^mongodb(\+srv)?:\/\//, "http://")).host;
    } catch {
      return "(unparseable DB_URL)";
    }
  })();

  let conn;
  try {
    conn = await mongoose.connect(ENV.DB_URL, {
      serverSelectionTimeoutMS: 15000,
    });
  } catch (error) {
    const isDns = /ENOTFOUND|EAI_AGAIN|querySrv/i.test(error.message);
    throw new Error(
      `cannot connect to ${host}: ${error.message}` +
        (isDns
          ? ` — the host does not resolve in DNS. DB_URL points at a MongoDB Atlas cluster that no longer exists (or was renamed); create a cluster and update DB_URL.`
          : "")
    );
  }
  console.log("✅ Connected to MongoDB:", conn.connection.host);
  return conn;
};
