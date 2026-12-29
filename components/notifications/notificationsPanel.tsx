"use client";

import { useState } from "react";
import Image from "next/image";
import { formatDistanceToNow } from "date-fns";
import { Bell, MessageSquare, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LoadingText } from "@/components/ui/loading-text";
import { useNotificationActions, useNotificationInbox } from "@/hooks/useNotifications";
import type { AppNotification } from "@/interfaces/notification";
import { getApiErrorMessage } from "@/lib/apiError";
import { humanize } from "@/lib/superAdmin";

const firstText = (data: AppNotification["data"], keys: string[]) =>
  keys.map((key) => data?.[key]).find((v): v is string => typeof v === "string" && !!v);

// The API sends a `kind` and ids rather than display text. Use any text that is
// included, and otherwise describe the kind.
const describe = ({ kind, data }: AppNotification) => ({
  title:
    firstText(data, ["title", "subject"]) ??
    (kind === "message" ? "New message" : humanize(kind) || "Notification"),
  message:
    firstText(data, ["message", "body", "text", "description"]) ??
    (kind === "message" ? "You have received a new message." : ""),
});

const timeAgo = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : formatDistanceToNow(date, { addSuffix: true });
};

function NotificationItem({
  notification,
  isPending,
  onToggle,
}: {
  notification: AppNotification;
  isPending: boolean;
  onToggle: () => void;
}) {
  const { title, message } = describe(notification);
  const isUnread = !notification.read_at;
  const Icon = notification.kind === "message" ? MessageSquare : Bell;

  return (
    <div className={`p-4 flex items-start gap-3 ${isUnread ? "bg-purple-50" : ""}`}>
      <div className="shrink-0 w-10 h-10 rounded-lg bg-white border border-[#E5E7EB] flex items-center justify-center">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <h4 className="font-semibold text-sm text-[#1A1A1A]">
            {title}
            {isUnread && <span className="sr-only"> (unread)</span>}
          </h4>
          <span className="text-xs text-[#666666] whitespace-nowrap">
            {timeAgo(notification.created_at)}
          </span>
        </div>
        {message && <p className="text-sm text-[#666666] mt-1 break-words">{message}</p>}
        <button
          type="button"
          onClick={onToggle}
          disabled={isPending}
          className="mt-2 text-primary text-xs font-medium hover:underline"
        >
          {isPending ? (
            <LoadingText size={12}>Updating...</LoadingText>
          ) : isUnread ? (
            "Mark as read"
          ) : (
            "Mark as unread"
          )}
        </button>
      </div>
    </div>
  );
}

export default function NotificationsPanel({
  unreadCount,
  onClose,
}: {
  unreadCount: number;
  onClose: () => void;
}) {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const {
    data,
    isPending,
    isError,
    refetch,
    isRefetching,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useNotificationInbox(unreadOnly);
  const { setRead, readAll } = useNotificationActions();

  const notifications = data?.pages.flatMap((page) => page.data) ?? [];

  const onError = (error: unknown) => {
    toast.error(getApiErrorMessage(error, "Failed to update notifications"));
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/20 z-40" onClick={onClose} />
      <div
        role="dialog"
        aria-label="Notifications"
        className="fixed right-4 md:right-6 top-[68px] w-[calc(100vw-2rem)] max-w-[400px] bg-white shadow-2xl border border-[#E5E7EB] z-50 overflow-hidden"
      >
        <div className="flex items-center justify-between p-4 border-b border-[#E5E7EB]">
          <h2 className="text-lg font-semibold text-[#1A1A1A]">Notifications</h2>
          <button
            onClick={onClose}
            aria-label="Close notifications"
            className="p-1 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-[#666666]" />
          </button>
        </div>

        <div className="flex items-center justify-between px-4 py-2 border-b border-[#E5E7EB]">
          <div className="flex gap-1">
            {[false, true].map((value) => (
              <button
                key={String(value)}
                onClick={() => setUnreadOnly(value)}
                aria-pressed={unreadOnly === value}
                className={`px-3 py-1 rounded-full text-sm ${
                  unreadOnly === value
                    ? "bg-primary text-white"
                    : "text-[#666666] hover:bg-gray-100"
                }`}
              >
                {value ? "Unread" : "All"}
              </button>
            ))}
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-primary"
            disabled={unreadCount === 0}
            isLoading={readAll.isPending}
            loadingText="Marking..."
            onClick={() => readAll.mutate(undefined, { onError })}
          >
            Mark all as read
          </Button>
        </div>

        <div className="max-h-[min(500px,calc(100vh-200px))] overflow-y-auto">
          {isPending ? (
            <div className="py-16 flex justify-center text-sm text-gray-500">
              <LoadingText>Loading notifications...</LoadingText>
            </div>
          ) : isError && notifications.length === 0 ? (
            <div className="py-16 flex flex-col items-center gap-3 text-sm text-gray-500">
              Could not load notifications.
              <Button
                variant="outline"
                size="sm"
                isLoading={isRefetching}
                loadingText="Retrying..."
                onClick={() => refetch()}
              >
                Try again
              </Button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-6">
              <Image src="/EmptyNotification.svg" alt="" width={120} height={120} />
              <h3 className="mt-6 text-xl font-semibold text-[#1A1A1A] mb-2">
                {unreadOnly ? "You're all caught up!" : "No notification yet!"}
              </h3>
              <p className="text-sm text-[#666666] text-center">
                {unreadOnly
                  ? "You have no unread notifications."
                  : "All your notifications will appear here."}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {notifications.map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                  isPending={setRead.isPending && setRead.variables?.id === notification.id}
                  onToggle={() =>
                    setRead.mutate(
                      { id: notification.id, read: !notification.read_at },
                      { onError }
                    )
                  }
                />
              ))}
              {hasNextPage && (
                <div className="p-3 flex justify-center">
                  <Button
                    variant="ghost"
                    size="sm"
                    isLoading={isFetchingNextPage}
                    loadingText="Loading..."
                    onClick={() => fetchNextPage()}
                  >
                    Load more
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
