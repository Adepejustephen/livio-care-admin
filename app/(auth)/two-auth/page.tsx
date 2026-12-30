"use client";

import AuthenticatorSetupSteps from "@/components/auth/authenticator-setup";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/apiError";
import { startLogin, verifyLoginCode } from "@/lib/session/client";
import { baseReducer, useLogin, useToken } from "@/store";
import { useMutation } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

const CODE_LENGTH = 6;
// The API locks the account for this long after this many incorrect codes
const MAX_ATTEMPTS = 5;
const LOCK_MS = 5 * 60_000;
const EMPTY_CODE = Array<string>(CODE_LENGTH).fill("");

export default function TwoFactorPage() {
  const router = useRouter();
  const login = useLogin();
  const signedIn = !!useToken();
  const [code, setCode] = useState(EMPTY_CODE);
  const [attempts, setAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const verify = useMutation({
    mutationFn: ({ id, otp }: { id: string; otp: string }) => verifyLoginCode(id, otp),
  });
  const restart = useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      startLogin(email, password),
  });

  // The pending login is only held in memory, so a reload has to start again
  useEffect(() => {
    if (!login && !signedIn) router.replace("/login");
  }, [login, signedIn, router]);

  // Redraw when the lock or the login runs out
  const deadline = lockedUntil || login?.expiresAt || 0;
  useEffect(() => {
    if (!deadline) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, deadline - Date.now()) + 50);
    return () => clearTimeout(timer);
  }, [deadline]);

  if (!login) return null;

  const { setup } = login;
  const otp = code.join("");
  const locked = now < lockedUntil;
  // A lock also ends the login it happened in
  const unusable = lockedUntil > 0 || now >= login.expiresAt;
  const busy = verify.isPending || restart.isPending;

  const clearCode = () => {
    setCode(EMPTY_CODE);
    // Wait until the inputs are enabled again
    setTimeout(() => inputRefs.current[0]?.focus());
  };

  const fillFrom = (index: number, text: string) => {
    const digits = text.replace(/\D/g, "").slice(0, CODE_LENGTH - index);
    const next = [...code];
    if (digits) [...digits].forEach((digit, i) => (next[index + i] = digit));
    else next[index] = "";
    setCode(next);
    if (digits) inputRefs.current[Math.min(index + digits.length, CODE_LENGTH - 1)]?.focus();
  };

  const handleChange = (index: number, value: string) => {
    // Typing over a filled box replaces its digit
    const typed = value.length === 2 ? value.replace(code[index], "") : value;
    fillFrom(index, typed);
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || unusable || otp.length !== CODE_LENGTH) return;
    // Setup can outlast the copy fetched on the login page
    router.prefetch("/dashboard");
    try {
      // The layout opens the dashboard as soon as the session starts
      await verify.mutateAsync({ id: login.challengeId, otp });
      if (setup) toast.success("Your authenticator app is set up.");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Verification failed. Please try again."));
      // Only a refused code uses up an attempt, a failed connection does not
      const status = (error as AxiosError).response?.status ?? 0;
      const refused = status === 400 || status === 401;
      if (refused) {
        setAttempts(attempts + 1);
        clearCode();
      }
      if (status === 423 || status === 429 || (refused && attempts + 1 >= MAX_ATTEMPTS)) {
        setNow(Date.now());
        setLockedUntil(Date.now() + LOCK_MS);
      }
    }
  };

  const handleRestart = async () => {
    try {
      await restart.mutateAsync(login);
      // Incorrect codes count against the account, so only a finished lock clears them
      if (lockedUntil) setAttempts(0);
      setLockedUntil(0);
      setNow(Date.now());
      const next = baseReducer.getState().login?.setup;
      if (next) setCode(EMPTY_CODE);
      else clearCode();
      if (setup && next && next.secret !== setup.secret) {
        toast.info(
          "You have a new setup key. Remove the Livio entry you just added and scan the new QR code.",
          { duration: 10_000 }
        );
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not start again. Please try again."));
    }
  };

  const handleBack = () => {
    baseReducer.getState().setLogin(null);
    router.replace("/login");
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="text-center mb-8">
        <h1 className="text-[24px] font-semibold text-[#1A1A1A] mb-2">
          {setup ? "Set up your authenticator app" : "Two-step verification"}
        </h1>
        <p className="text-[14px] text-[#666666]">
          {setup
            ? "Every administrator needs one to log in. You only set this up once."
            : "Enter the 6-digit code from your authenticator app for"}
        </p>
        {!setup && (
          <p className="text-[14px] font-medium text-[#1A1A1A] break-words">{login.email}</p>
        )}
      </div>

      {setup && !unusable && <AuthenticatorSetupSteps setup={setup} />}

      <div className="flex justify-center gap-2 sm:gap-3 mb-4">
        {code.map((digit, index) => (
          <input
            key={index}
            ref={(el) => {
              inputRefs.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            aria-label={`Digit ${index + 1}`}
            // Focusing would scroll past the setup steps on a phone
            autoFocus={index === 0 && !setup}
            disabled={busy || unusable}
            value={digit}
            onPaste={(e) => {
              e.preventDefault();
              fillFrom(0, e.clipboardData.getData("text"));
            }}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            className="w-12 h-14 text-center text-2xl font-semibold bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg focus:ring-1 focus:ring-[#4C1D95] focus:border-[#4C1D95] disabled:opacity-50"
          />
        ))}
      </div>

      {unusable && (
        <p role="alert" className="text-center text-sm text-red-600">
          {locked
            ? "Too many incorrect codes. Please wait a few minutes, then start again."
            : "This login has expired. Start again to continue."}
        </p>
      )}
      {attempts > 0 && !unusable && (
        <p className="text-center text-sm text-[#666666]">
          Each code works once. Wait for the app to show the next one, and check that your
          phone sets its time automatically.
        </p>
      )}

      {unusable ? (
        <Button
          key="restart"
          type="button"
          onClick={handleRestart}
          disabled={locked || busy}
          isLoading={restart.isPending}
          loadingText="Starting again..."
          className="w-full h-[48px] mt-8 text-white text-sm font-medium rounded-lg"
        >
          Start again
        </Button>
      ) : (
        <Button
          key="verify"
          type="submit"
          disabled={busy || otp.length !== CODE_LENGTH}
          isLoading={verify.isPending}
          loadingText="Verifying..."
          className="w-full h-[48px] mt-8 text-white text-sm font-medium rounded-lg"
        >
          {setup ? "Finish setup" : "Verify"}
        </Button>
      )}

      <div className="text-center mt-6">
        <button
          type="button"
          onClick={handleBack}
          className="text-sm text-[#666666] hover:text-[#4C1D95]"
        >
          Back to login
        </button>
      </div>
    </form>
  );
}
