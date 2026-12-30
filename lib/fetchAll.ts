import { getRequest } from "@/api/axiosIntance";
import type { Paginated } from "@/interfaces/super-admin";

const MAX_PAGES = 50;

/** Every row of a list that the API only gives page by page. */
export const fetchAll = async <T>(url: string): Promise<T[]> => {
  const all: T[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const { data } = await getRequest(url, { params: { page } });
    if (Array.isArray(data)) return data;
    const { results, next } = data as Paginated<T>;
    all.push(...results);
    if (!next) break;
  }
  return all;
};
