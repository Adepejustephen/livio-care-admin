import { useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postRequest } from "@/api/axiosIntance";
import type { SubscriptionAction } from "@/interfaces/super-admin";

/** Changes an organization's subscription in Stripe. */
export const useSubscriptionAction = (agencyId: string) => {
  const queryClient = useQueryClient();
  const attempt = useRef<{ body: string; key: string } | null>(null);

  return useMutation({
    mutationFn: async (action: SubscriptionAction) => {
      // A retry must reuse its key, so that it cannot be charged twice
      const body = JSON.stringify(action);
      if (attempt.current?.body !== body) attempt.current = { body, key: crypto.randomUUID() };
      return postRequest(`super-admin/agencies/${agencyId}/subscription/`, action, {
        headers: { "Idempotency-Key": attempt.current.key },
      });
    },
    onSuccess: () => {
      attempt.current = null;
      for (const key of ["agencies", "agencies-analytics", "dashboard", "reports"]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
      queryClient.invalidateQueries({ queryKey: ["agency-details", agencyId] });
      return queryClient.invalidateQueries({ queryKey: ["agency-subscription", agencyId] });
    },
    onError: (error) => {
      const status = (error as { response?: { status?: number } }).response?.status ?? 0;
      // A refused request changed nothing, so the next one is a new operation
      if ([400, 402, 403, 404, 422].includes(status)) attempt.current = null;
    },
  });
};
