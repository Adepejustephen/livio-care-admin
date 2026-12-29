"use client";

import type { AxiosError } from "axios";
import useCustomQuery from "@/hooks/useCustomQuery";
import type { DashboardAnalytics } from "@/interfaces/super-admin";
import { useUser } from "@/store";

const isRefused = (error: unknown) =>
  [401, 403].includes((error as AxiosError | null)?.response?.status ?? 0);

/**
 * Keeps agency accounts out of the super admin app. An account is only turned
 * away when it belongs to an agency AND the API refuses it super admin data, so a
 * platform member with limited privileges is never locked out by mistake.
 */
export const useAdminAccess = (enabled: boolean) => {
  const user = useUser();
  const isAgencyUser =
    !!user && !user.is_staff && (!!user.agency || user.role_type === "caregiver");

  const { isLoading, error } = useCustomQuery<DashboardAnalytics>(
    { url: "super-admin/dashboard/analytics/" },
    {
      queryKey: ["admin-access", user?.id],
      enabled: enabled && isAgencyUser,
      retry: (count, err) => !isRefused(err) && count < 2,
    }
  );

  return {
    isChecking: isAgencyUser && isLoading,
    isDenied: isAgencyUser && isRefused(error),
  };
};
