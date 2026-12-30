"use client";

import { Button } from "@/components/ui/button";
import type { AuthenticatorSetup } from "@/store";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";

/** The QR code is drawn on this page, so the key never goes to another service. */
export default function AuthenticatorSetupSteps({ setup }: { setup: AuthenticatorSetup }) {
  const copyKey = async () => {
    try {
      await navigator.clipboard.writeText(setup.secret);
      toast.success("Setup key copied");
    } catch {
      toast.error("Could not copy the key. Please type it in instead.");
    }
  };

  return (
    <ol className="space-y-6 mb-4 text-sm text-[#1A1A1A] list-decimal pl-5">
      <li>
        Install an authenticator app on your phone, such as Google Authenticator, Microsoft
        Authenticator or Authy.
      </li>
      <li>
        In the app, add an account and scan this QR code.
        <div className="flex justify-center my-4 -ml-5">
          <div className="p-3 bg-white border border-[#E5E7EB] rounded-lg">
            <QRCodeSVG value={setup.uri} size={176} marginSize={2} title="Authenticator setup QR code" />
          </div>
        </div>
        <a
          href={setup.uri}
          className="block text-center mb-4 -ml-5 font-medium text-[#4C1D95] underline lg:hidden"
        >
          On your phone? Open your authenticator app
        </a>
        <p className="text-[#666666] mb-2">Can&apos;t scan it? Enter this setup key instead:</p>
        <div className="flex items-center gap-2">
          <code className="flex-1 px-3 py-2 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] break-words">
            {setup.secret.match(/.{1,4}/g)?.join(" ")}
          </code>
          <Button type="button" variant="outline" size="sm" onClick={copyKey}>
            Copy
          </Button>
        </div>
      </li>
      <li>Enter the 6-digit code the app shows.</li>
    </ol>
  );
}
