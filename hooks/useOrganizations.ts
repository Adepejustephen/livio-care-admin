import { useQuery } from "@tanstack/react-query";
import type { AgencySummary } from "@/interfaces/super-admin";
import { fetchAll } from "@/lib/fetchAll";

/** Every organization, for pickers. */
export const useOrganizations = () =>
  useQuery({
    queryKey: ["agencies", "all"],
    queryFn: () => fetchAll<AgencySummary>("super-admin/agencies/"),
    staleTime: 180_000,
  });
