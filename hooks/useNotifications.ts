"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { deleteRequest, getRequest, postRequest } from "@/api/axiosIntance";
import type { NotificationPage } from "@/interfaces/notification";
import { useUser } from "@/store";

const PAGE_SIZE = 20;
const POLL_INTERVAL = 60_000;

const isRefused = (error: unknown) =>
  [401, 403].includes((error as AxiosError | null)?.response?.status ?? 0);

// Keyed by user so one account never sees another's cached inbox.
const useNotificationsKey = () => ["notifications", useUser()?.id] as const;

export const useUnreadCount = () => {
  const key = useNotificationsKey();
  const { data } = useQuery({
    queryKey: [...key, "unread-count"],
    queryFn: async (): Promise<number> => {
      const res = await getRequest("notifications/unread-count/", {
        background: true,
      });
      return res.data?.data?.unread_count ?? 0;
    },
    // Stop asking once the API refuses this account
    refetchInterval: (query) => (isRefused(query.state.error) ? false : POLL_INTERVAL),
    retry: false,
  });
  return data ?? 0;
};

export const useNotificationInbox = (unreadOnly: boolean) => {
  const key = useNotificationsKey();
  return useInfiniteQuery({
    queryKey: [...key, "inbox", unreadOnly],
    queryFn: async ({ pageParam }): Promise<NotificationPage> => {
      const res = await getRequest("notifications/", {
        background: true,
        params: {
          unread: unreadOnly ? true : undefined,
          limit: PAGE_SIZE,
          offset: pageParam,
        },
      });
      return res.data;
    },
    initialPageParam: 0,
    // Stop on a short page, so this works whether `count` is the total or not.
    getNextPageParam: (lastPage, pages) =>
      lastPage.data.length < PAGE_SIZE ? undefined : pages.length * PAGE_SIZE,
    refetchInterval: (query) => (isRefused(query.state.error) ? false : POLL_INTERVAL),
    retry: 1,
  });
};

export const useNotificationActions = () => {
  const queryClient = useQueryClient();
  const key = useNotificationsKey();
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });

  const setRead = useMutation({
    mutationFn: ({ id, read }: { id: string; read: boolean }) =>
      read
        ? postRequest(`notifications/${id}/read/`, {})
        : deleteRequest(`notifications/${id}/read/`, undefined),
    onSuccess: refresh,
  });

  const readAll = useMutation({
    mutationFn: () => postRequest("notifications/read-all/", {}),
    onSuccess: refresh,
  });

  return { setRead, readAll };
};
