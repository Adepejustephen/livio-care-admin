"use client";


import  Sidebar  from "@/components/sidebar";
import Navbar from "@/components/navbar";
import { usePathname, useRouter } from "next/navigation";
import EmptyComponent from "@/components/ui/EmptyComponent";
import PageLoader from "@/components/ui/page-loader";
import { useAuthenticated } from "@/hooks/useAuthentication";
import { canOpen, getHomePage } from "@/lib/permissions";
import { useReady, useUser } from "@/store";
import { useEffect } from "react";


export default function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const ready = useReady();
  const router = useRouter();
  const isAuth = useAuthenticated();
  const user = useUser();
  const pathname = usePathname();

  useEffect(() => {
    // Decide only once the session cookie has been checked
    if (ready && !isAuth) router.replace("/login");
  }, [ready, isAuth, router]);

  // Login always leads to the dashboard, which not every role can open
  const redirecting = isAuth && pathname === "/dashboard" && !canOpen(user, pathname);
  useEffect(() => {
    if (redirecting) router.replace(getHomePage(user));
  }, [redirecting, user, router]);


  // Never render pages without a session, or they would send tokenless requests
  if (!isAuth || redirecting) {
    return <PageLoader />;
  }

  return (
    <div className="flex min-h-screen bg-[#F9FAFB]">
      <Sidebar />
      <div className="flex-1 min-w-0">
        <Navbar />
        <main>
          {canOpen(user, pathname) ? (
            children
          ) : (
            <div className="py-20">
              <EmptyComponent
                variant="primary"
                text="Your role does not include access to this page."
              />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
