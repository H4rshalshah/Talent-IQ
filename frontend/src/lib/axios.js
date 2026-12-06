import axios from "axios";

/**
 * Clerk's session token has to travel with every request: the backend sits on a
 * different origin, so the browser never sends Clerk's `__session` cookie and
 * every protected route would answer 401. `main.jsx` registers the getter once
 * Clerk is loaded.
 */
let getTokenFn = null;

export const setAuthTokenGetter = (fn) => {
  getTokenFn = typeof fn === "function" ? fn : null;
};

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true, // by adding this field browser will send the cookies to server automatically, on every single req
  // A sleeping free-tier backend used to leave requests pending forever, which
  // made every loading spinner rotate indefinitely. Always settle the request.
  timeout: 30000,
});

axiosInstance.interceptors.request.use(async (config) => {
  if (!getTokenFn) return config;

  try {
    const token = await getTokenFn();
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch (error) {
    // No session available yet — let the request go out and surface the real
    // 401 instead of hiding it behind a client-side failure.
    console.warn("[Talent-IQ] Could not attach auth token:", error?.message || error);
  }

  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error?.code === "ECONNABORTED" ||
      /timeout/i.test(error?.message || "")
    ) {
      error.friendlyMessage =
        "The server took too long to respond. It may be waking up — please try again.";
    } else if (!error?.response) {
      error.friendlyMessage =
        "Could not reach the server. Check your connection and try again.";
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
