"use client";

import { AuthIllustration } from "@/components/auth/auth-illustration";
import PageLoader from "@/components/ui/page-loader";
import { useAuthenticated } from "@/hooks/useAuthentication";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useReady } from "@/store";
import { useEffect } from "react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ready = useReady();
  const router = useRouter();
  const isAuth = useAuthenticated();

  // The only place that opens the dashboard after a login. A second navigation from the
  // page itself would cancel this one and start over.
  useEffect(() => {
    if (isAuth) router.replace("/dashboard");
  }, [isAuth, router]);

  // Also shown while the dashboard opens, so the screen is never blank
  if (!ready || isAuth) return <PageLoader />;

  // The frame every auth screen shares. Pages only render what goes under the logo.
  return (
    <div className="flex relative h-screen overflow-auto custom-scrollbar">
      <AuthIllustration />
      <div className="min-h-full h-fit w-full flex items-center justify-center bg-white lg:w-1/2">
        <div className="w-full max-w-[480px] p-6 md:p-8">
          <div className="flex justify-center mb-8">
            <Image src="/logo.svg" alt="Livio Care Logo" width={120} height={40} priority />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
