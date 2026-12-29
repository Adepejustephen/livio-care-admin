import { format } from "date-fns";
import type { Paginated } from "@/interfaces/super-admin";

/**
 * Total pages without knowing the server's page size: any page that has a
 * `next` is full, and a page without one is the last.
 */
export const getTotalPages = (
  data: Paginated<unknown> | undefined,
  page: number
): number => {
  if (!data?.next || !data.results?.length) return page;
  return Math.max(page + 1, Math.ceil(data.count / data.results.length));
};

export const formatDate = (
  value: string | null | undefined,
  pattern = "dd/MM/yyyy"
): string => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : format(date, pattern);
};

export const formatMoney = (
  amount: string | number | null | undefined,
  currency = "usd"
): string => {
  const value = Number(amount ?? 0);
  try {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
    }).format(value);
  } catch {
    return `${value} ${currency}`;
  }
};

/** "no_of_caregivers" -> "No of caregivers" */
export const humanize = (value: string | null | undefined): string => {
  if (!value) return "";
  const text = value.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

// ---------------------------------------------------------------------------
// plan-distribution and recent-activities have no saved response in the Postman
// collection, so these accept the plausible shapes instead of assuming one.
// ---------------------------------------------------------------------------

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  !!value && typeof value === "object" && !Array.isArray(value);

const pick = (item: Json, keys: string[]): unknown =>
  keys.map((key) => item[key]).find((v) => v !== undefined && v !== null);

const findArray = (value: unknown, keys: string[]): unknown[] | undefined => {
  if (Array.isArray(value)) return value;
  if (!isObject(value)) return undefined;
  for (const key of [...keys, "results", "data"]) {
    const nested = value[key];
    if (Array.isArray(nested)) return nested;
    if (isObject(nested)) {
      const found = findArray(nested, keys);
      if (found) return found;
    }
  }
  return undefined;
};

export interface PlanShare {
  name: string;
  count: number;
}

const COUNT_KEYS = ["count", "total", "value", "agencies", "agency_count", "total_agencies", "subscribers", "subscriptions"];

export const parsePlanDistribution = (raw: unknown): PlanShare[] => {
  // Parallel arrays, the same style as revenue-chart
  if (isObject(raw)) {
    const names = pick(raw, ["plans", "labels", "plan_names"]);
    const counts = pick(raw, ["counts", "values", "data", "agencies", "distribution"]);
    if (
      Array.isArray(names) &&
      Array.isArray(counts) &&
      names.every((n) => typeof n === "string")
    ) {
      return names.map((name, i) => ({ name, count: Number(counts[i]) || 0 }));
    }
  }

  const list = findArray(raw, ["plans", "distribution", "plan_distribution"]);
  if (list) {
    return list.filter(isObject).map((item) => ({
      name: String(pick(item, ["plan_name", "name", "plan", "label"]) ?? "Unknown"),
      count: Number(pick(item, COUNT_KEYS)) || 0,
    }));
  }

  // { basic: 3, premium: 1 }
  if (isObject(raw)) {
    const map = [raw.distribution, raw.plan_distribution, raw.data].find(isObject) ?? raw;
    return Object.entries(map)
      .filter(([key, value]) => typeof value === "number" && !key.startsWith("total"))
      .map(([name, count]) => ({ name, count: count as number }));
  }
  return [];
};

export interface Activity {
  title: string;
  description: string;
  actor: string;
  picture: string | null;
  timestamp: string | null;
}

const asText = (value: unknown): string => (typeof value === "string" ? value : "");

export const parseActivities = (raw: unknown): Activity[] =>
  (findArray(raw, ["activities", "recent_activities", "recent_activity"]) ?? [])
    .filter(isObject)
    .map((item) => {
      const by = pick(item, ["performed_by", "user", "actor"]);
      return {
        title: humanize(asText(pick(item, ["action", "title", "activity_type", "type"]))) || "Activity",
        description: asText(pick(item, ["description", "message", "details"])),
        actor: isObject(by)
          ? asText(pick(by, ["full_name", "name", "email"]))
          : asText(by) || asText(item.performed_by_name) || asText(item.agency_name),
        picture: isObject(by) ? asText(by.profile_picture) || null : null,
        timestamp: asText(pick(item, ["timestamp", "created_at", "date"])) || null,
      };
    });
