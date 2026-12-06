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

/**
 * Reads must fail fast: a list/stat request that hangs keeps a skeleton on
 * screen forever. 10s is long enough for a cold free-tier backend to answer
 * and short enough that a user sees an error instead of an endless spinner.
 */
export const DEFAULT_TIMEOUT_MS = 10_000;

/**
 * Generative endpoints (AI question, answer evaluation, report, code review,
 * roadmap) legitimately take 30-90s. They opt in with `{ longRunning: true }`
 * so the 10s read budget never cuts them off.
 */
export const LONG_RUNNING_TIMEOUT_MS = 120_000;

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true, // by adding this field browser will send the cookies to server automatically, on every single req
  // Every request must settle: a promise that never resolves is what leaves
  // loading spinners rotating indefinitely.
  timeout: DEFAULT_TIMEOUT_MS,
});

axiosInstance.interceptors.request.use(async (config) => {
  if (config.longRunning) config.timeout = LONG_RUNNING_TIMEOUT_MS;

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
      error?.code === "ETIMEDOUT" ||
      /timeout/i.test(error?.message || "")
    ) {
      error.isTimeout = true;
      error.friendlyMessage =
        "The server took too long to respond. It may be waking up — please try again.";
    } else if (!error?.response) {
      error.isNetworkError = true;
      error.friendlyMessage =
        "Could not reach the server. Check your connection and try again.";
    } else if (error.response.status === 401) {
      error.friendlyMessage = "Your session expired. Please sign in again.";
    } else if (error.response.status >= 500) {
      error.friendlyMessage = "The server hit an error. Please try again.";
    }
    return Promise.reject(error);
  }
);

/**
 * Single place that turns any axios/react-query error into something a human
 * can read — used by every error state so no component shows a raw stack.
 */
export const describeApiError = (error, fallback = "Something went wrong. Please try again.") =>
  error?.friendlyMessage ||
  error?.response?.data?.message ||
  error?.message ||
  fallback;

export default axiosInstance;
