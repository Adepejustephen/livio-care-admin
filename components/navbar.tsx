"use client";

import { useUser } from "@/store";
import { Input } from "./ui/input";
import { Bell, Search, MapPin, Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { Avatar, AvatarImage } from "./ui/avatar";
import { removeInitialsFromName } from "@/lib/utils";
import { useState } from "react";
import NotificationsPanel from "@/components/notifications/notificationsPanel";
import { useUnreadCount } from "@/hooks/useNotifications";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import Sidebar from "@/components/sidebar";

export default function Navbar() {
  const user = useUser();
  const pathname = usePathname();
  const [showNotifications, setShowNotifications] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const unreadCount = useUnreadCount();

  const formatPathname = (path: string) => {
    const cleanPath = path.replace(/^\/(\(home\)|\(auth\))\//, "");
    const lastSegment = cleanPath.split("/").pop() || "";
    return (
      lastSegment.charAt(0).toUpperCase() +
      lastSegment.slice(1).replace(/-/g, " ")
    );
  };

  return (
    <>
      <div className="h-[72px] px-4 md:px-6 border-b border-[#E5E7EB] bg-white flex items-center left-0 justify-between sticky top-0 z-50 gap-4">
        <div className="flex items-center gap-3">
          <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
            <SheetTrigger asChild>
              <button className="md:hidden p-1 hover:bg-gray-100 rounded-lg">
                <Menu className="w-6 h-6 text-[#666666]" />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-[240px]">
            <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
            <Sidebar className="flex w-full border-none h-full" onClose={() => setIsMobileMenuOpen(false)} />
          </SheetContent>
          </Sheet>
          <h1 className="text-base md:text-lg font-semibold capitalize truncate">
            {formatPathname(pathname)}
          </h1>
        </div>

        <div className="hidden md:flex items-center gap-10">
          <div className="relative w-[320px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#666666] w-4 h-4" />
            <Input
              type="search"
              placeholder="Find anything"
              className="pl-9 h-10 bg-[#F9FAFB] border-[#E5E7EB] placeholder:text-[#666666] rounded-xl"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 md:gap-4 ml-auto">
          <div className="flex items-center gap-2">
            <Avatar className="w-8 h-8 rounded-full border-2 border-primary">
              <AvatarImage
                src={
                  user?.profile_picture ??
                  `https://avatar.iran.liara.run/username?username=${removeInitialsFromName(
                    `${user?.first_name ?? ""} ${user?.last_name ?? ""}`
                  )}`
                }
              />
            </Avatar>
            <div className="hidden md:flex flex-col">
              <span className="text-sm font-semibold text-[#1A1A1A]">
                {user?.role} {user?.first_name}
              </span>
              <div className="flex items-center gap-1 text-xs text-[#666666]">
                <MapPin className="w-3 h-3" />
                <span>Ontario, Cananda</span>
              </div>
            </div>
          </div>

          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2 hover:bg-gray-100 rounded-full transition-colors"
              aria-label={`Notifications, ${unreadCount} unread`}
            >
              <Bell className="w-5 h-5 text-[#666666] cursor-pointer" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-semibold rounded-full flex items-center justify-center">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {showNotifications && (
        <NotificationsPanel
          unreadCount={unreadCount}
          onClose={() => setShowNotifications(false)}
        />
      )}
    </>
  );
}