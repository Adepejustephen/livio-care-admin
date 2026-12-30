"use client";

import { useState } from "react";
import { Building2, CircleCheck, HeartHandshake, Wallet } from "lucide-react";
import BillingSummary from "@/components/dashboard/billing-summary";
import ExportReports from "@/components/dashboard/export-reports";
import GrowthChart from "@/components/dashboard/growth-chart";
import { Panel } from "@/components/dashboard/panel";
import PlanRevenue from "@/components/dashboard/plan-revenue";
import { StatCard } from "@/components/dashboard/stat-card";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCan } from "@/hooks/useCan";
import useCustomQuery from "@/hooks/useCustomQuery";
import type { DashboardAnalytics, RevenueChartData } from "@/interfaces/super-admin";
import { REPORTS } from "@/lib/reports";
import {
  formatDate,
  formatMoney,
  formatTimeAgo,
  humanize,
  parseActivities,
  parsePlanDistribution,
} from "@/lib/superAdmin";

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 5 }, (_, i) => String(CURRENT_YEAR - i));

function Change({ value, suffix = "" }: { value?: number; suffix?: string }) {
  if (value === undefined || value === null) return null;
  const color =
    value > 0 ? "text-green-500" : value < 0 ? "text-red-500" : "text-gray-500";
  return (
    <p className={`${color} text-xs`}>
      {value > 0 ? "+" : ""}
      {value}
      {suffix} from last month
    </p>
  );
}

export default function DashboardPage() {
  const can = useCan();
  const [year, setYear] = useState(String(CURRENT_YEAR));

  const {
    data: analytics,
    isLoading: loadingAnalytics,
    isError: analyticsError,
  } = useCustomQuery<DashboardAnalytics>(
    { url: "super-admin/dashboard/analytics/" },
    { queryKey: ["dashboard", "analytics"] }
  );
  const chartQuery = useCustomQuery<RevenueChartData>(
    { url: "super-admin/dashboard/revenue-chart/", config: { params: { year } } },
    { queryKey: ["dashboard", "revenue-chart", year] }
  );
  const planQuery = useCustomQuery<unknown>(
    { url: "super-admin/dashboard/plan-distribution/" },
    { queryKey: ["dashboard", "plan-distribution"] }
  );
  const activityQuery = useCustomQuery<unknown>(
    { url: "super-admin/dashboard/recent-activities/" },
    { queryKey: ["dashboard", "recent-activities"] }
  );

  const chart = chartQuery.data;
  const revenue = (chart?.months ?? []).map((month, i) => ({
    month,
    revenue: Number(chart?.revenue?.[i] ?? 0),
  }));
  const plans = parsePlanDistribution(planQuery.data).map((p) => ({
    ...p,
    name: humanize(p.name),
  }));
  const activities = parseActivities(activityQuery.data);
  const stat = (value: React.ReactNode) => (analyticsError ? "—" : value);

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Revenue"
          icon={Wallet}
          value={stat(formatMoney(analytics?.total_revenue))}
          bg="#FCF6FF"
          loading={loadingAnalytics}
        >
          <Change value={analytics?.revenue_change_percentage} suffix="%" />
        </StatCard>
        <StatCard
          label="Active Organizations"
          icon={CircleCheck}
          value={stat(analytics?.total_active_agencies ?? 0)}
          bg="#FFF6F6"
          loading={loadingAnalytics}
        >
          <Change value={analytics?.active_agencies_change} />
        </StatCard>
        <StatCard
          label="Total Organizations"
          icon={Building2}
          value={stat(analytics?.total_agencies ?? 0)}
          bg="#F6F9FF"
          loading={loadingAnalytics}
        >
          <Change value={analytics?.agencies_change} />
        </StatCard>
        <StatCard
          label="Total Active Caregivers"
          icon={HeartHandshake}
          value={stat(analytics?.total_active_caregivers ?? 0)}
          bg="#EEFFF5"
          loading={loadingAnalytics}
        >
          {analytics && (
            <p className="text-gray-500 text-xs">of {analytics.total_caregivers} total</p>
          )}
        </StatCard>
      </div>

      {can("manage_billing") && <BillingSummary />}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-semibold">Reports</h2>
        <div className="flex items-center gap-2">
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger className="w-28 h-9 py-0 bg-white" aria-label="Reports year">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {YEARS.map((y) => (
                <SelectItem key={y} value={y}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <ExportReports title={`Reports for ${year}`} reports={REPORTS} params={{ year }} />
        </div>
      </div>

      <div className="grid md:grid-cols-2 grid-cols-1 gap-6">
        <Panel
          title="Revenue Overview"
          subject="revenue"
          query={chartQuery}
          className="md:col-span-2"
        >
          <ChartContainer
            config={{ revenue: { label: "Revenue ($)", color: "#6F2DA8" } }}
            className="h-[360px] w-full"
          >
            <LineChart data={revenue}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Legend verticalAlign="top" align="right" wrapperStyle={{ paddingBottom: 8 }} />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="var(--color-revenue)"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ChartContainer>
        </Panel>

        <GrowthChart year={year} />
        <PlanRevenue year={year} />

        <Panel
          title="Plan Distribution"
          subject="plan distribution"
          query={planQuery}
          empty={plans.length === 0 && "No plan data yet"}
        >
          <ChartContainer
            config={{ count: { label: "Organizations", color: "#6F2DA8" } }}
            className="h-[300px] w-full"
          >
            <BarChart data={plans}>
              <XAxis dataKey="name" axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar
                dataKey="count"
                fill="var(--color-count)"
                radius={[4, 4, 0, 0]}
                maxBarSize={56}
              />
            </BarChart>
          </ChartContainer>
        </Panel>

        <Panel
          title="Recent Activity"
          subject="recent activity"
          query={activityQuery}
          empty={activities.length === 0 && "No recent activity"}
        >
          <ul className="divide-y max-h-[400px] overflow-y-auto custom-scrollbar">
            {activities.map((activity, index) => (
              <li key={index} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                <Avatar className="h-8 w-8">
                  {activity.picture && <AvatarImage src={activity.picture} alt="" />}
                  <AvatarFallback className="text-xs">
                    {(activity.actor || activity.title).charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0 break-words">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-sm font-medium text-[#1A1A1A]">{activity.title}</p>
                    <time
                      dateTime={activity.timestamp ?? undefined}
                      title={formatDate(activity.timestamp, "d MMM yyyy, HH:mm")}
                      className="shrink-0 text-xs text-[#666]"
                    >
                      {formatTimeAgo(activity.timestamp)}
                    </time>
                  </div>
                  {activity.subject && <p className="text-sm text-[#666]">{activity.subject}</p>}
                  {activity.description && (
                    <p className="text-sm text-[#666]">{activity.description}</p>
                  )}
                  {activity.actor && (
                    <p className="text-xs text-[#767676] mt-1">by {activity.actor}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
