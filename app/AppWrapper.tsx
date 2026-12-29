"use client";

import { useEffect } from "react";
import type { AxiosError } from "axios";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import SessionManager from "@/components/session/sessionManager";
import { baseReducer } from "@/store";
import { sfPro } from "./fonts";

// Asking again cannot fix a refused or missing resource. Retrying those kept pages
// on their loading state for about 7 extra seconds.
const isRetryable = (error: unknown) => {
  const status = (error as AxiosError | null)?.response?.status;
  return !status || status >= 500 || status === 408 || status === 429;
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failures, error) => isRetryable(error) && failures < 2,
      retryDelay: (attempt) => Math.min(500 * 2 ** attempt, 4000),
      // Pages visited recently open instantly and refresh in the background
      gcTime: 30 * 60_000,
    },
  },
});

function AppWrapper({ children }: { children: React.ReactNode }) {
    // However a session ends, its data must not reach the next account
    useEffect(
        () =>
            baseReducer.subscribe((state, previous) => {
                if (previous.user && previous.user.id !== state.user?.id) queryClient.clear();
            }),
        []
    );

    return (
          <QueryClientProvider client={queryClient}>
                <SessionManager />
                <div className={`${sfPro.className}`}>
                    {children}
                </div>
          </QueryClientProvider>
    );
}

export default AppWrapper;