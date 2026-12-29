"use client";


import  Sidebar  from "@/components/sidebar";
import Navbar from "@/components/navbar";
import { useRouter} from "next/navigation";
import { useAuthenticated } from "@/hooks/useAuthentication";
import { useEffect, useState } from "react";


export default function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const isAuth = useAuthenticated();

  // The stored session is only readable in the browser, so the first render
  // always looks signed out. Decide after mounting.
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (mounted && !isAuth) router.replace("/login");
  }, [mounted, isAuth, router]);

  // Never render pages without a session, or they would send tokenless requests
  if (!mounted || !isAuth) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="flex space-x-2">
          <div className="w-6 h-6 rounded-full bg-primary animate-[moveRight_1s_infinite_0ms] relative" />
          <div className="w-6 h-6 rounded-full bg-primary/40 animate-[moveLeft_1s_infinite_0ms] relative" />
        </div>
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
