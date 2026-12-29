"use client";

import { useAuthenticated } from "@/hooks/useAuthentication";
import { useReady } from "@/store";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function Home() {
  const router = useRouter();
  const ready = useReady();
  const isAuth = useAuthenticated();

  useEffect(() => {
    if (ready) router.replace(isAuth ? "/dashboard" : "/login");
  }, [ready, isAuth, router]);

  return (
    <div className="h-screen flex items-center justify-center">
      <div className="flex space-x-2">
        <div className="w-6 h-6 rounded-full bg-primary animate-[moveRight_1s_infinite_0ms] relative" />
        <div className="w-6 h-6 rounded-full bg-primary/40 animate-[moveLeft_1s_infinite_0ms] relative" />
      </div>
    </div>
  );
}
