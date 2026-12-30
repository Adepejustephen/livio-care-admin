import axios, { type AxiosRequestConfig } from "axios";
import { baseReducer, type AuthenticatorSetup } from "@/store";

const http = axios.create({
  baseURL: "/api/session",
  headers: { "Content-Type": "application/json" },
});

const SIGNED_OUT_KEY = "livio:signed-out";
const CHANNEL = "livio-session";

// How long the API waits for the code after the password
const CHALLENGE_LIFETIME_MS = 5 * 60_000;

export type SignOutReason = "manual" | "idle";

const storage = {
  get: (key: string) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set: (key: string, value: string | null) => {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {
      // Storage can be blocked. Only cross-tab niceties depend on it.
    }
  },
};
export { storage };

// Each call may replace the cookie, so they run one at a time. Otherwise a late
// renewal could bring back a cookie that logging out had just removed.
let queue: Promise<unknown> = Promise.resolve();
const send = <T>(action: string, payload: unknown = {}, config?: AxiosRequestConfig) => {
  const run = queue.then(() => http.post<T>(`/${action}`, payload, config));
  queue = run.catch(() => {});
  return run;
};

interface ChallengeBody {
  data: { challenge_id: string; expires_at?: string; setup: AuthenticatorSetup | null };
}

/**
 * Checks the password and opens a login that waits for the authenticator app's code.
 * Calling it again replaces the previous login, which is how an expired one restarts.
 */
export const startLogin = async (email: string, password: string) => {
  const { data } = await send<ChallengeBody>("login", { email, password });
  const { challenge_id, expires_at, setup } = data.data;

  // Trust the server's expiry only when this device's clock roughly agrees with it
  const left = expires_at ? Date.parse(expires_at) - Date.now() : NaN;
  const lifetime = left > 0 && left <= CHALLENGE_LIFETIME_MS ? left : CHALLENGE_LIFETIME_MS;
  baseReducer.getState().setLogin({
    email,
    password,
    challengeId: challenge_id,
    expiresAt: Date.now() + lifetime,
    setup,
  });
};

/** Completes the login with the authenticator app's code and starts the session. */
export const verifyLoginCode = async (challengeId: string, otp: string) => {
  const { data } = await send<{ data: { access_token: string; user: User } }>("verify-otp", {
    challenge_id: challengeId,
    otp,
  });
  storage.set(SIGNED_OUT_KEY, null);
  baseReducer.getState().setSession(data.data.user, data.data.access_token);
};

interface RefreshBody {
  data: { access_token: string; user: User } | null;
}

/** Restores the session after a page load. */
export const restoreSession = async () => {
  try {
    if (storage.get(SIGNED_OUT_KEY)) {
      // An earlier logout never reached the server: finish it instead
      await send("logout");
      storage.set(SIGNED_OUT_KEY, null);
      return;
    }
    const { data } = await send<RefreshBody>("refresh");
    if (data.data) baseReducer.getState().setSession(data.data.user, data.data.access_token);
  } catch {
    // Without a server there is no session to restore. The cookie is kept.
  } finally {
    baseReducer.getState().setReady(true);
  }
};

/** Returns a new access token, or null when the session is over. Throws if unreachable. */
export const renewAccessToken = async (): Promise<string | null> => {
  const before = baseReducer.getState().user?.id;
  const { data } = await send<RefreshBody>("refresh");
  const { user, setToken } = baseReducer.getState();
  if (!data.data || user?.id !== before) return null;
  if (data.data.user.id !== before) {
    // Another tab signed in as someone else. Never act as them with this page's data.
    window.location.reload();
    return null;
  }
  setToken(data.data.access_token);
  return data.data.access_token;
};

/** Tells the server the user is still active. */
export const touchSession = () => send("touch").catch(() => {});

const openChannel = () =>
  typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(CHANNEL);

/** Runs when another tab signs out. Returns a cleanup function. */
export const onRemoteSignOut = (callback: (reason: SignOutReason) => void) => {
  const channel = openChannel();
  if (channel) channel.onmessage = (event) => callback(event.data);
  return () => channel?.close();
};

/** Ends the session here, in the other tabs and on the server. */
export const signOut = async (reason: SignOutReason = "manual") => {
  const { token, setReset } = baseReducer.getState();
  storage.set(SIGNED_OUT_KEY, "1");
  setReset();
  const channel = openChannel();
  channel?.postMessage(reason);
  channel?.close();
  try {
    await send("logout", {}, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      timeout: 45_000,
    });
    storage.set(SIGNED_OUT_KEY, null);
  } catch {
    // The marker stays, so the next page load finishes the logout
  }
};
