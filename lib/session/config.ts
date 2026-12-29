/** Signed-in users are logged out after this long without activity. */
export const IDLE_TIMEOUT_MS = 10 * 60_000;

/** How long before the logout the user is warned. */
export const IDLE_WARNING_MS = 60_000;

/** While the user is active, the session cookie is renewed at most this often. */
export const TOUCH_INTERVAL_MS = 30_000;
