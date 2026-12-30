"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { IDLE_TIMEOUT_MS, IDLE_WARNING_MS, TOUCH_INTERVAL_MS } from "@/lib/session/config";
import {
  onRemoteSignOut,
  restoreSession,
  signOut,
  storage,
  touchSession,
  type SignOutReason,
} from "@/lib/session/client";
import { baseReducer, useToken } from "@/store";

const ACTIVITY_KEY = "livio:last-activity";
const WARNING_ID = "idle-warning";
const NOTICE_ID = "idle-notice";
// Long enough to read the notice after coming back
const NOTICE_MS = 4000;
const EVENTS = ["pointerdown", "pointermove", "keydown", "wheel", "scroll", "touchstart"];

/** The user may be away, so the notice waits for them to come back before it closes. */
const showNotice = () => {
  toast.info("You were logged out after 10 minutes of inactivity.", {
    id: NOTICE_ID,
    duration: Infinity,
    closeButton: true,
  });
  const onReturn = () => {
    EVENTS.forEach((name) => window.removeEventListener(name, onReturn, true));
    setTimeout(() => toast.dismiss(NOTICE_ID), NOTICE_MS);
  };
  EVENTS.forEach((name) => window.addEventListener(name, onReturn, true));
};

const announce = (reason: SignOutReason) => {
  toast.dismiss(WARNING_ID);
  if (reason === "idle") showNotice();
};

/** Restores the session on load and ends it after a period without activity. */
export default function SessionManager() {
  const signedIn = !!useToken();

  useEffect(() => {
    // Earlier versions kept tokens and personal details here
    storage.set("auth", null);
    restoreSession();
    return onRemoteSignOut((reason) => {
      if (!baseReducer.getState().token) return;
      baseReducer.getState().setReset();
      announce(reason);
    });
  }, []);

  useEffect(() => {
    if (!signedIn) return;
    toast.dismiss(NOTICE_ID);

    let last = Date.now();
    let touched = 0;
    let warned = false;

    // Activity in any tab keeps every tab signed in
    const idleFor = () =>
      Date.now() - Math.max(last, Number(storage.get(ACTIVITY_KEY)) || 0);

    const check = () => {
      const idle = idleFor();
      if (idle >= IDLE_TIMEOUT_MS) {
        announce("idle");
        signOut("idle");
        return false;
      }
      const shouldWarn = idle >= IDLE_TIMEOUT_MS - IDLE_WARNING_MS;
      if (shouldWarn && !warned) {
        toast.warning("You will be logged out in 1 minute because of inactivity.", {
          id: WARNING_ID,
          description: "Move the mouse or press a key to stay logged in.",
          duration: Infinity,
        });
      } else if (!shouldWarn && warned) {
        toast.dismiss(WARNING_ID);
      }
      warned = shouldWarn;
      return true;
    };

    const record = () => {
      const now = Date.now();
      if (now - last < 1000 && touched) return;
      // After sleep the first event comes before the timer: it must not revive a
      // session that has already run out.
      if (!check()) return;
      last = now;
      storage.set(ACTIVITY_KEY, String(now));
      if (warned) check();
      if (now - touched >= TOUCH_INTERVAL_MS) {
        touched = now;
        touchSession();
      }
    };

    storage.set(ACTIVITY_KEY, String(last));
    record();

    const timer = setInterval(check, 5000);
    const onVisible = () => document.visibilityState === "visible" && check();
    const options = { passive: true, capture: true };
    EVENTS.forEach((name) => window.addEventListener(name, record, options));
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      // Nothing is left to close the warning once these listeners are gone
      toast.dismiss(WARNING_ID);
      EVENTS.forEach((name) => window.removeEventListener(name, record, options));
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [signedIn]);

  return null;
}
