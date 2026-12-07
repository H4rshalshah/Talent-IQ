import { useState, useEffect } from "react";
import { StreamChat } from "stream-chat";
import toast from "react-hot-toast";
import { initializeStreamClient, disconnectStreamClient } from "../lib/stream";
import { sessionApi } from "../api/sessions";

function useStreamClient(session, loadingSession, isHost, isParticipant) {
  const [streamClient, setStreamClient] = useState(null);
  const [call, setCall] = useState(null);
  const [chatClient, setChatClient] = useState(null);
  const [channel, setChannel] = useState(null);
  const [isInitializingCall, setIsInitializingCall] = useState(true);

  useEffect(() => {
    let videoCall = null;
    let chatClientInstance = null;

    const initCall = async () => {
      // Any early return must resolve the initialising flag, otherwise the
      // session page spins on "Connecting to video call..." forever.
      if (!session?.callId || (!isHost && !isParticipant) || session.status === "completed") {
        setIsInitializingCall(false);
        return;
      }

      try {
        const { token, apiKey: apiKeyFromServer, userId, userName, userImage } =
          await sessionApi.getStreamToken();

        const resolvedApiKey = apiKeyFromServer || import.meta.env.VITE_STREAM_API_KEY;

        const client = await initializeStreamClient(
          {
            id: userId,
            name: userName,
            image: userImage,
          },
          token,
          resolvedApiKey
        );

        setStreamClient(client);

        videoCall = client.call("default", session.callId);
        await videoCall.join({ create: true });
        setCall(videoCall);

        chatClientInstance = StreamChat.getInstance(resolvedApiKey);

        await chatClientInstance.connectUser(
          {
            id: userId,
            name: userName,
            image: userImage,
          },
          token
        );
        setChatClient(chatClientInstance);

        const chatChannel = chatClientInstance.channel("messaging", session.callId);
        await chatChannel.watch();
        setChannel(chatChannel);
      } catch (error) {
        toast.error("Failed to join video call");
        console.error("Error init call", error);
      } finally {
        setIsInitializingCall(false);
      }
    };

    if (session && !loadingSession) initCall();

    // cleanup — turn the camera/mic OFF and leave the call so the devices
    // are actually released (browser indicator turns off, like other coding-
    // interview platforms). Disabling before leave() stops the local tracks;
    // without this the camera light can stay on after leaving.
    return () => {
      // iife
      (async () => {
        try {
          if (videoCall) {
            try {
              await videoCall.camera?.disable();
            } catch {
              /* camera may already be off */
            }
            try {
              await videoCall.microphone?.disable();
            } catch {
              /* mic may already be off */
            }
            try {
              await videoCall.leave();
            } catch {
              /* call may already be left/deleted */
            }
          }
          if (chatClientInstance) await chatClientInstance.disconnectUser();
          await disconnectStreamClient();
        } catch (error) {
          console.error("Cleanup error:", error);
        }
      })();
    };
  }, [session, loadingSession, isHost, isParticipant]);

  return {
    streamClient,
    call,
    chatClient,
    channel,
    isInitializingCall,
  };
}

export default useStreamClient;
