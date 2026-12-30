import { useQuery } from "@tanstack/react-query";
import { getRequest } from "@/api/axiosIntance";
import type { AgencySummary, Paginated } from "@/interfaces/super-admin";

const MAX_PAGES = 50;

/** Every organization, for pickers. The API only lists them page by page. */
export const useOrganizations = () =>
  useQuery({
    queryKey: ["agencies", "all"],
    queryFn: async () => {
      const all: AgencySummary[] = [];
      for (let page = 1; page <= MAX_PAGES; page++) {
        const { data } = await getRequest("super-admin/agencies/", { params: { page } });
        const { results, next } = data as Paginated<AgencySummary>;
        all.push(...results);
        if (!next) break;
      }
      return all;
    },
    staleTime: 180_000,
  });
