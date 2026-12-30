import { NextRequest, NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/apiUrl";
import { IDLE_TIMEOUT_MS, TOUCH_INTERVAL_MS } from "@/lib/session/config";

/**
 * Holds the refresh token on behalf of the browser. It lives in an HttpOnly cookie
 * that is only sent to these routes, so scripts on the page can never read it. The
 * short-lived access token is handed to the page, which keeps it in memory.
 */

// Agency sessions used another name. Their tokens are not accepted by this portal.
const COOKIE = "livio_admin_session";

// Renewals are throttled, so allow for one interval on top of the idle limit.
const MAX_AGE_MS = IDLE_TIMEOUT_MS + TOUCH_INTERVAL_MS;

/** What the interface needs after a reload. */
interface SessionUser {
  id: string;
  first_name: string;
  last_name: string;
  role: string;
  priviledges: string[];
  profile_picture: null;
}

interface ApiMember {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role_name: string;
  role_permissions?: { name: string }[];
}

interface Session {
  refresh: string;
  user: SessionUser;
  expires: number;
}

type Json = Record<string, unknown>;

const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

const isLocal = (host: string) => /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);

const getHost = (req: NextRequest) =>
  req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "";

/** Browsers always send Origin on a POST, so anything else is not our own page. */
const isSameOrigin = (req: NextRequest) => {
  try {
    return new URL(req.headers.get("origin") ?? "").host === getHost(req);
  } catch {
    return false;
  }
};

const cookieOptions = (req: NextRequest) => ({
  httpOnly: true,
  sameSite: "strict" as const,
  secure: !isLocal(getHost(req)),
  path: "/api/session",
});

const writeSession = (req: NextRequest, res: NextResponse, session: Session) => {
  const value = Buffer.from(JSON.stringify(session)).toString("base64url");
  const maxAge = Math.max(0, Math.floor((session.expires - Date.now()) / 1000));
  res.cookies.set(COOKIE, value, { ...cookieOptions(req), maxAge });
  return res;
};

const clearSession = (req: NextRequest, res: NextResponse) => {
  res.cookies.set(COOKIE, "", { ...cookieOptions(req), maxAge: 0 });
  return res;
};

const readSession = (req: NextRequest): Session | null => {
  try {
    const raw = req.cookies.get(COOKIE)?.value;
    if (!raw) return null;
    const session = JSON.parse(Buffer.from(raw, "base64url").toString()) as Session;
    return session.refresh && session.expires > Date.now() ? session : null;
  } catch {
    return null;
  }
};

const callApi = async (req: NextRequest, path: string, body: unknown, token?: string) => {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  // Keep the visitor's own device and address on the API's session list
  for (const name of ["user-agent", "x-forwarded-for"]) {
    const value = req.headers.get(name);
    if (value) headers[name] = value;
  }
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE_URL}/${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const data = (await res.json().catch(() => null)) as Json | null;
  return { status: res.status, ok: res.ok, data };
};

const refreshAccess = async (req: NextRequest, refresh: string) => {
  const res = await callApi(req, "auth/token/refresh/", { refresh });
  const data = (res.data?.access ? res.data : res.data?.data) as Json | undefined;
  return {
    status: res.status,
    access: typeof data?.access === "string" ? data.access : null,
    refresh: typeof data?.refresh === "string" ? data.refresh : refresh,
  };
};

const badResponse = () =>
  json({ status: false, message: "Unexpected response from the server" }, 502);

/**
 * Step one: checks the password. Never starts a session. Until an authenticator app
 * has been confirmed, the API also returns the key to add to it. That key is passed on
 * to the page and must never be logged or stored.
 */
const login = async (req: NextRequest) => {
  const res = await callApi(req, "super-admin/auth/login/", await req.json());
  if (!res.data) return badResponse();
  if (!res.ok) return json(res.data, res.status);

  const challenge = (res.data.challenge_id ? res.data : res.data.data) as Json | undefined;
  if (typeof challenge?.challenge_id !== "string") return badResponse();
  const { challenge_id, expires_at, requires_2fa_setup, secret, provisioning_uri } = challenge;
  if (!requires_2fa_setup) return json({ data: { challenge_id, expires_at, setup: null } });

  if (typeof secret !== "string" || typeof provisioning_uri !== "string") return badResponse();
  if (!provisioning_uri.startsWith("otpauth://")) return badResponse();
  return json({
    data: { challenge_id, expires_at, setup: { secret, uri: provisioning_uri } },
  });
};

/** Step two: exchanges the authenticator app's code for a session. */
const verifyOtp = async (req: NextRequest) => {
  const res = await callApi(req, "super-admin/auth/verify-otp/", await req.json());
  if (!res.data) return badResponse();
  if (!res.ok) return json(res.data, res.status);

  const { access_token, refresh_token, user } = (res.data.data ?? {}) as {
    access_token?: string;
    refresh_token?: string;
    user?: ApiMember;
  };
  if (!access_token || !refresh_token || !user) return badResponse();

  const sessionUser: SessionUser = {
    id: user.id,
    first_name: user.first_name,
    last_name: user.last_name,
    // The API's own `role` is an id
    role: user.role_name,
    priviledges: (user.role_permissions ?? []).map(({ name }) => name),
    profile_picture: null,
  };
  return writeSession(
    req,
    json({ data: { access_token, user: { ...sessionUser, email: user.email } } }),
    { refresh: refresh_token, user: sessionUser, expires: Date.now() + MAX_AGE_MS }
  );
};

const refresh = async (req: NextRequest) => {
  const session = readSession(req);
  // A session from before privileges were stored has to sign in again
  if (!session?.user.priviledges) return clearSession(req, json({ data: null }));

  const res = await refreshAccess(req, session.refresh);
  if (res.access) {
    const body = json({ data: { access_token: res.access, user: session.user } });
    // Automatic refreshes must not count as activity, so the expiry stays the same
    return res.refresh === session.refresh
      ? body
      : writeSession(req, body, { ...session, refresh: res.refresh });
  }
  if ([400, 401, 403].includes(res.status)) return clearSession(req, json({ data: null }));
  return json({ status: false, message: "Could not renew the session" }, 502);
};

const touch = (req: NextRequest) => {
  const session = readSession(req);
  if (!session) return json({ data: null });
  return writeSession(req, json({ data: true }), {
    ...session,
    expires: Date.now() + MAX_AGE_MS,
  });
};

const logout = async (req: NextRequest) => {
  const session = readSession(req);
  if (session) {
    try {
      const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
      const first = token ? await callApi(req, "auth/logout/", {}, token) : null;
      if (!first || first.status === 401) {
        // The access token has expired, but the API needs a valid one to revoke
        const { access } = await refreshAccess(req, session.refresh);
        if (access) await callApi(req, "auth/logout/", {}, access);
      }
    } catch {
      // The cookie must go even when the API is unreachable
    }
  }
  return clearSession(req, json({ data: null }));
};

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ action: string }> }
) {
  if (!isSameOrigin(req)) return json({ status: false, message: "Forbidden" }, 403);

  const { action } = await params;
  try {
    if (action === "login") return await login(req);
    if (action === "verify-otp") return await verifyOtp(req);
    if (action === "refresh") return await refresh(req);
    if (action === "touch") return touch(req);
    if (action === "logout") return await logout(req);
    return json({ status: false, message: "Not found" }, 404);
  } catch {
    return json(
      { status: false, message: "Could not reach the server. Please try again." },
      502
    );
  }
}
