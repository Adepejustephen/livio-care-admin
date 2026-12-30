"use client";

import { Panel } from "@/components/dashboard/panel";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import useCustomQuery from "@/hooks/useCustomQuery";
import type { PlanRevenueRow, Report } from "@/interfaces/super-admin";
import { formatMoney, humanize } from "@/lib/superAdmin";

/** A table, because a plan can earn in several currencies that share no axis. */
export default function PlanRevenue({ year }: { year: string }) {
  const query = useCustomQuery<Report<PlanRevenueRow>>(
    { url: "super-admin/reports/revenue-by-plan/", config: { params: { year, group_by: "month" } } },
    { queryKey: ["dashboard", "revenue-by-plan", year] }
  );
  const rows = query.data?.results ?? [];

  return (
    <Panel
      title="Revenue by Plan"
      subject="revenue by plan"
      query={query}
      empty={rows.length === 0 && `No plan revenue in ${year}`}
    >
      <div className="max-h-[300px] overflow-y-auto custom-scrollbar">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Plan</TableHead>
              <TableHead className="text-right">Invoices</TableHead>
              <TableHead className="text-right">Gross revenue</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, i) => (
              <TableRow key={i}>
                <TableCell className="font-medium">{humanize(row.plan_name) || "No plan"}</TableCell>
                <TableCell className="text-right tabular-nums">{row.invoice_count}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatMoney(row.gross_revenue, row.currency)}{" "}
                  <span className="text-xs text-gray-500">{row.currency.toUpperCase()}</span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Panel>
  );
}
