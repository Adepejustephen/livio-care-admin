"use client";


import  Sidebar  from "@/components/sidebar";
import Navbar from "@/components/navbar";
import { useRouter} from "next/navigation";
import PageLoader from "@/components/ui/page-loader";
import { useAuthenticated } from "@/hooks/useAuthentication";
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


  // Never render pages without a session, or they would send tokenless requests
  if (!isAuth) {
    return <PageLoader />;
  }

  return (
    <div className="flex min-h-screen bg-[#F9FAFB]">
      <Sidebar />
      <div className="flex-1 min-w-0">
        <Navbar />
        <main>{children}</main>
      </div>
    </div>
  );
}
