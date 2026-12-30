import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postRequest } from "@/api/axiosIntance";

// Kept until the API answers, so that a retry reuses its key and cannot be charged twice
const attempts = new Map<string, string>();

interface BillingAction {
  url: string;
  payload: object;
}

/** Sends a change to Stripe, then refreshes the given query keys. */
export const useBillingAction = <Response = unknown>(refresh: string[]) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ url, payload }: BillingAction): Promise<Response> => {
      const attempt = url + JSON.stringify(payload);
      const key = attempts.get(attempt) ?? crypto.randomUUID();
      attempts.set(attempt, key);
      try {
        const { data } = await postRequest(url, payload, { headers: { "Idempotency-Key": key } });
        attempts.delete(attempt);
        return data;
      } catch (error) {
        const status = (error as { response?: { status?: number } }).response?.status ?? 0;
        // A refused request changed nothing, so the next one is a new operation
        if ([400, 402, 403, 404, 422].includes(status)) attempts.delete(attempt);
        throw error;
      }
    },
    onSuccess: () => {
      for (const key of [...refresh, "dashboard", "reports"]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
    },
  });
};
