import { StreamChat } from "stream-chat";
import { StreamClient } from "@stream-io/node-sdk";
import { ENV } from "./env.js";

const apiKey = ENV.STREAM_API_KEY;
const apiSecret = ENV.STREAM_API_SECRET;

if (!apiKey || !apiSecret) {
  console.error("STREAM_API_KEY or STREAM_API_SECRET is missing");
}

// Both SDKs default to a 3s request timeout, which is too tight in practice:
// creating a video call regularly takes ~3s on its own, so interview rooms
// failed with "The request was aborted due to the 3000ms timeout" even though
// the credentials were valid. Give writes enough room to finish.
const STREAM_TIMEOUT_MS = 20_000;

export const chatClient = StreamChat.getInstance(apiKey, apiSecret, {
  timeout: STREAM_TIMEOUT_MS, // will be used chat features
});
export const streamClient = new StreamClient(apiKey, apiSecret, {
  timeout: STREAM_TIMEOUT_MS, // will be used for video calls
});

export const upsertStreamUser = async (userData) => {
  try {
    await chatClient.upsertUser(userData);
    console.log("Stream user upserted successfully:", userData);
  } catch (error) {
    console.error("Error upserting Stream user:", error);
  }
};

export const deleteStreamUser = async (userId) => {
  try {
    await chatClient.deleteUser(userId);
    console.log("Stream user deleted successfully:", userId);
  } catch (error) {
    console.error("Error deleting the Stream user:", error);
  }
};
