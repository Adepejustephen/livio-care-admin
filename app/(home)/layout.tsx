"use client";


import  Sidebar  from "@/components/sidebar";
import Navbar from "@/components/navbar";
import { useRouter} from "next/navigation";
import { useAuthenticated } from "@/hooks/useAuthentication";
import { useAdminAccess } from "@/hooks/useAdminAccess";
import { useLogout } from "@/hooks/useLogout";
import { Button } from "@/components/ui/button";
import { useReady } from "@/store";
import { useEffect } from "react";


export default function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const ready = useReady();
  const router = useRouter();
  const isAuth = useAuthenticated();

  useEffect(() => {
    // Decide only once the session cookie has been checked
    if (ready && !isAuth) router.replace("/login");
  }, [ready, isAuth, router]);

  const { isChecking, isDenied } = useAdminAccess(isAuth);
  const logout = useLogout();

  // Never render pages without a session, or they would send tokenless requests
  if (!isAuth || isChecking) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="flex space-x-2">
          <div className="w-6 h-6 rounded-full bg-primary animate-[moveRight_1s_infinite_0ms] relative" />
          <div className="w-6 h-6 rounded-full bg-primary/40 animate-[moveLeft_1s_infinite_0ms] relative" />
        </div>
      </div>
    );
  }

  if (isDenied) {
    return (
      <div className="h-screen flex flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="text-xl font-semibold">You don&apos;t have access to this dashboard</h1>
        <p className="text-sm text-[#666666] max-w-sm">
          It is only for Livio Care platform administrators. Agency accounts should sign in to the
          agency portal.
        </p>
        <Button onClick={logout}>Log out</Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#F9FAFB]">
      <Sidebar />
      <div className="flex-1">
        <Navbar />
        <main>{children}</main>
      </div>
    </div>
  );
}
