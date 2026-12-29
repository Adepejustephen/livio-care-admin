import { NextRequest, NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/apiUrl";
import { IDLE_TIMEOUT_MS, TOUCH_INTERVAL_MS } from "@/lib/session/config";

/**
 * Holds the refresh token on behalf of the browser. It lives in an HttpOnly cookie
 * that is only sent to these routes, so scripts on the page can never read it. The
 * short-lived access token is handed to the page, which keeps it in memory.
 */

const COOKIE = "livio_session";

// Renewals are throttled, so allow for one interval on top of the idle limit.
const MAX_AGE_MS = IDLE_TIMEOUT_MS + TOUCH_INTERVAL_MS;

// Requests that start a session, and the API endpoint each one stands for.
const SIGN_IN: Record<string, string> = {
  login: "auth/login/",
  "login-2fa": "auth/login/2fa/",
  "verify-email": "auth/verify-email/",
  "accept-invitation": "super-admin/invitations/accept-invitation/",
};

/** What the interface needs after a reload. Deliberately holds no names or emails. */
interface SessionUser {
  id: number;
  role?: string;
  role_type?: string | null;
  is_staff?: boolean;
  agency?: { id: string };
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

const signIn = async (req: NextRequest, path: string) => {
  const res = await callApi(req, path, await req.json());
  if (!res.data) return json({ status: false, message: "Unexpected response from the server" }, 502);

  const { refresh_token, ...data } = (res.data.data ?? {}) as Json;
  if (!res.ok || typeof refresh_token !== "string" || !data.user) {
    // An error, or a step such as 2FA that has not started a session yet
    return json(refresh_token ? { ...res.data, data } : res.data, res.status);
  }

  const user = data.user as SessionUser;
  return writeSession(req, json({ ...res.data, data }, res.status), {
    refresh: refresh_token,
    user: {
      id: user.id,
      role: user.role,
      role_type: user.role_type,
      is_staff: user.is_staff,
      agency: user.agency ? { id: user.agency.id } : undefined,
    },
    expires: Date.now() + MAX_AGE_MS,
  });
};

const refresh = async (req: NextRequest) => {
  const session = readSession(req);
  if (!session) return clearSession(req, json({ data: null }));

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
      const body = { refresh_token: session.refresh };
      const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
      const first = token ? await callApi(req, "auth/logout/", body, token) : null;
      if (!first || first.status === 401) {
        // The access token has expired, but the API needs a valid one to revoke
        const { access } = await refreshAccess(req, session.refresh);
        if (access) await callApi(req, "auth/logout/", body, access);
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
    if (Object.hasOwn(SIGN_IN, action)) return await signIn(req, SIGN_IN[action]);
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
