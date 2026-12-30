import { format, subMonths } from "date-fns";
import { MONTHS } from "@/lib/superAdmin";

export interface ReportType {
  id: string;
  label: string;
  /** What the report counts. */
  counts: string;
  monthly?: boolean;
  byPlan?: boolean;
  money?: boolean;
}

export const REPORTS: ReportType[] = [
  { id: "revenue", label: "Revenue", counts: "Invoices", monthly: true, money: true },
  { id: "revenue-by-plan", label: "Revenue by plan", counts: "Invoices", byPlan: true, money: true },
  { id: "growth", label: "Growth", counts: "New organizations", monthly: true },
  { id: "cancellations", label: "Cancellations", counts: "Cancellations", monthly: true, byPlan: true },
];

export const REPORT_TABS = [
  { id: "revenue", label: "Revenue", reports: ["revenue", "revenue-by-plan"] },
  { id: "growth", label: "Growth", reports: ["growth"] },
  { id: "cancellations", label: "Cancellations", reports: ["cancellations"] },
].map((tab) => ({ ...tab, reports: REPORTS.filter(({ id }) => tab.reports.includes(id)) }));

export const PERIODS = [
  { value: "this-month", label: "This month" },
  { value: "last-month", label: "Last month" },
  { value: "this-year", label: "This year" },
  { value: "last-year", label: "Last year" },
  { value: "custom", label: "Custom range" },
];

export interface ReportRange {
  params: Record<string, string>;
  /** First and last month, as yyyy-MM. */
  from: string;
  to: string;
}

/** Null while a custom range is incomplete or the wrong way round. */
export const getReportRange = (period: string, start: string, end: string): ReportRange | null => {
  if (period === "all") return { params: {}, from: "", to: "" };
  const today = new Date();
  if (period === "custom") {
    if (start < "2000" || end < start) return null;
    return {
      params: { start_date: start, end_date: end },
      from: start.slice(0, 7),
      to: end.slice(0, 7),
    };
  }
  if (period.endsWith("month")) {
    const month = format(period === "this-month" ? today : subMonths(today, 1), "yyyy-MM");
    return { params: { month }, from: month, to: month };
  }
  const thisYear = period === "this-year";
  const year = String(today.getFullYear() - (thisYear ? 0 : 1));
  return {
    params: { year },
    from: `${year}-01`,
    to: thisYear ? format(today, "yyyy-MM") : `${year}-12`,
  };
};

/** Every month in the range, so months without data still show. */
export const monthsInRange = ({ from, to }: ReportRange): string[] => {
  const months: string[] = [];
  let [year, month] = from.split("-").map(Number);
  for (;;) {
    const key = `${year}-${String(month).padStart(2, "0")}`;
    if (key > to) return months;
    months.push(key);
    if (++month > 12) [year, month] = [year + 1, 1];
  }
};

/** "2026-12-01T00:00:00Z" -> "Dec 2026", whatever the local time zone. */
export const formatMonth = (period: string) =>
  `${MONTHS[Number(period.slice(5, 7)) - 1]} ${period.slice(0, 4)}`;
