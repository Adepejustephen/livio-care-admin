"use client";

import { useState } from "react";
import { Banknote, Hash } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Money } from "@/components/dashboard/billing-summary";
import { Panel } from "@/components/dashboard/panel";
import { StatCard } from "@/components/dashboard/stat-card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import useCustomQuery from "@/hooks/useCustomQuery";
import type { Report, ReportRow } from "@/interfaces/super-admin";
import { formatMonth, monthsInRange, type ReportRange, type ReportType } from "@/lib/reports";
import { formatMoney, humanize } from "@/lib/superAdmin";

const planOf = (row: ReportRow) => humanize(row.plan_name ?? row.plan__name) || "No plan";
const countOf = (row: ReportRow) =>
  Number(row.organizations ?? row.cancellations ?? row.invoice_count ?? 0);
const amountOf = (row: ReportRow) => Number(row.gross_revenue ?? 0);

const sumBy = (
  rows: ReportRow[],
  key: (row: ReportRow) => string,
  value: (row: ReportRow) => number,
  start: string[] = []
) => {
  const totals = new Map(start.map((name) => [name, 0]));
  for (const row of rows) totals.set(key(row), (totals.get(key(row)) ?? 0) + value(row));
  return totals;
};

interface ReportViewProps {
  report: ReportType;
  range: ReportRange;
  showTotals?: boolean;
}

export default function ReportView({ report, range, showTotals = true }: ReportViewProps) {
  const [chosen, setChosen] = useState("");
  const { id, label, counts, monthly, byPlan, money } = report;
  const query = useCustomQuery<Report<ReportRow>>(
    {
      url: `super-admin/reports/${id}/`,
      config: { params: { ...range.params, group_by: "month" } },
    },
    { queryKey: ["reports", id, range.params] }
  );
  const rows = query.data?.results ?? [];
  const empty = rows.length === 0 && "Nothing to report for this period";
  const stat = (value: React.ReactNode) => (query.isError ? "—" : value);

  const amounts = sumBy(rows, (row) => row.currency ?? "usd", amountOf);
  const currencies = [...amounts.keys()];
  const currency = currencies.includes(chosen) ? chosen : currencies[0];

  const totals = sumBy(
    money ? rows.filter((row) => (row.currency ?? "usd") === currency) : rows,
    monthly ? (row) => (row.period ?? "").slice(0, 7) : planOf,
    money ? amountOf : countOf,
    monthly ? monthsInRange(range) : []
  );
  const chart = [...totals].map(([name, value]) => ({
    name: monthly ? formatMonth(name) : name,
    value,
  }));
  const measure = money ? "Gross revenue" : counts;

  return (
    <div className="space-y-6">
      {showTotals && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {money && (
            <StatCard
              label="Gross Revenue"
              icon={Banknote}
              bg="#FCF6FF"
              loading={query.isLoading}
              value={stat(
                <Money
                  rows={[...amounts].map(([currency, amount]) => ({
                    currency,
                    amount: String(amount),
                  }))}
                />
              )}
            />
          )}
          <StatCard
            label={counts}
            icon={Hash}
            bg="#F6F9FF"
            loading={query.isLoading}
            value={stat(rows.reduce((sum, row) => sum + countOf(row), 0))}
          />
        </div>
      )}

      <Panel
        title={`${measure} by ${monthly ? "month" : "plan"}`}
        subject="this report"
        query={query}
        empty={empty}
        action={
          money &&
          currencies.length > 1 && (
            <Select value={currency} onValueChange={setChosen}>
              <SelectTrigger className="w-24 h-9 py-0 bg-white" aria-label="Chart currency">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {currencies.map((code) => (
                  <SelectItem key={code} value={code}>
                    {code.toUpperCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )
        }
      >
        <ChartContainer
          config={{ value: { label: measure, color: "#6F2DA8" } }}
          className="h-[300px] w-full"
        >
          <BarChart data={chart}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="name" axisLine={false} tickLine={false} fontSize={11} />
            <YAxis
              allowDecimals={!!money}
              axisLine={false}
              tickLine={false}
              width={money ? 72 : 32}
              tickFormatter={(value) =>
                money ? formatMoney(value, currency).replace(/\.00$/, "") : value
              }
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  formatter={(value) => (
                    <span className="font-medium">
                      {measure}: {money ? formatMoney(Number(value), currency) : String(value)}
                    </span>
                  )}
                />
              }
            />
            <Bar
              dataKey="value"
              fill="var(--color-value)"
              radius={[4, 4, 0, 0]}
              maxBarSize={40}
            />
          </BarChart>
        </ChartContainer>
      </Panel>

      {rows.length > 0 && (
        <Panel title={`${label} details`} subject="this report" query={query}>
          <Table>
            <TableHeader>
              <TableRow>
                {monthly && <TableHead>Month</TableHead>}
                {byPlan && <TableHead>Plan</TableHead>}
                <TableHead className="text-right">{counts}</TableHead>
                {money && <TableHead className="text-right">Gross revenue</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, i) => (
                <TableRow key={i}>
                  {monthly && (
                    <TableCell className="font-medium">
                      {row.period ? formatMonth(row.period) : "—"}
                    </TableCell>
                  )}
                  {byPlan && <TableCell className="font-medium">{planOf(row)}</TableCell>}
                  <TableCell className="text-right tabular-nums">{countOf(row)}</TableCell>
                  {money && (
                    <TableCell className="text-right tabular-nums">
                      {formatMoney(row.gross_revenue, row.currency)}{" "}
                      <span className="text-xs text-gray-500">{row.currency?.toUpperCase()}</span>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>
      )}
    </div>
  );
}
