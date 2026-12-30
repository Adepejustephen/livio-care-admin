"use client";

import PageLoader from "@/components/ui/page-loader";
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

  return <PageLoader />;
}
