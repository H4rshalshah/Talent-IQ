import { requireAuth } from "@clerk/express";
import User from "../models/User.js";
import { upsertStreamUser } from "../lib/stream.js";
import { fail } from "../lib/apiResponse.js";

// If the Clerk -> Inngest webhook isn't configured (common in local dev), a
// newly signed-in user has no record in MongoDB yet. This fallback provisions
// the user from the Clerk API on first request so the app works out of the box.
async function provisionUserFromClerk(clerkId) {
  const secret = process.env.CLERK_SECRET_KEY;
  if (!secret) return null;

  let email = null;

  try {
    const response = await fetch(`https://api.clerk.com/v1/users/${clerkId}`, {
      headers: { Authorization: `Bearer ${secret}` },
    });
    if (!response.ok) {
      console.warn("⚠️ Clerk user fetch failed:", response.status);
      return null;
    }

    const data = await response.json();
    email = data.email_addresses?.[0]?.email_address || `${clerkId}@clerk.local`;
    const name = [data.first_name, data.last_name].filter(Boolean).join(" ") || "Candidate";
    const profileImage = data.image_url || "";

    // The same person can already exist under an older Clerk user id (e.g. after
    // moving between Clerk instances). Re-link that record instead of failing on
    // the unique email index, so their history stays attached.
    const existing = await User.findOne({ email });
    if (existing) {
      if (existing.clerkId !== clerkId) {
        existing.clerkId = clerkId;
      }
      if (!existing.name) existing.name = name;
      if (!existing.profileImage) existing.profileImage = profileImage;
      await existing.save();
      return existing;
    }

    const user = await User.create({
      clerkId,
      email,
      name,
      profileImage,
    });

    // keep Stream in sync so video calls work immediately
    try {
      await upsertStreamUser({ id: clerkId, name, image: data.image_url || "" });
    } catch (error) {
      console.warn("⚠️ Stream user upsert failed during provisioning:", error.message);
    }

    return user;
  } catch (error) {
    // Two concurrent first requests can both try to create the user.
    if (error?.code === 11000) {
      if (email) return User.findOne({ email });
      return User.findOne({ clerkId });
    }
    console.warn("⚠️ Could not provision user from Clerk:", error.message);
    return null;
  }
}

export const protectRoute = [
  requireAuth(),
  async (req, res, next) => {
    try {
      const clerkId = req.auth().userId;

      if (!clerkId) return fail(res, "Unauthorized - invalid token", 401, "UNAUTHORIZED");

      // find user in db by clerk ID
      let user = await User.findOne({ clerkId });

      // auto-provision when the sync webhook hasn't run yet
      if (!user) {
        user = await provisionUserFromClerk(clerkId);
      }

      if (!user) return fail(res, "User account not found or could not be provisioned", 404, "USER_NOT_FOUND");

      // attach user to req
      req.user = user;

      next();
    } catch (error) {
      console.error("Error in protectRoute middleware", error);
      fail(res, "Internal Server Error", 500, "INTERNAL_ERROR");
    }
  },
];
