"use client";

import { useState } from "react";
import { IoIosNotificationsOutline } from "react-icons/io";
import { Card } from "@/components/ui/card";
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
import useCustomQuery from "@/hooks/useCustomQuery";
import type { DashboardAnalytics, RevenueChartData } from "@/interfaces/super-admin";
import {
  formatDate,
  formatMoney,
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

function StatCard({
  label,
  value,
  bg,
  loading,
  children,
}: {
  label: string;
  value: React.ReactNode;
  bg: string;
  loading: boolean;
  children?: React.ReactNode;
}) {
  return (
    <Card className="px-4 py-6 shadow border-gray-100" style={{ backgroundColor: bg }}>
      <div className="flex items-center gap-2 text-sm font-medium mb-2">
        <div className="rounded-full p-1 bg-[#FFDFDF]">
          <IoIosNotificationsOutline color="#F63636" />
        </div>
        {label}
      </div>
      {loading ? (
        <div className="h-8 bg-gray-200 rounded animate-pulse" />
      ) : (
        <>
          <p className="text-2xl font-semibold">{value}</p>
          {children}
        </>
      )}
    </Card>
  );
}

function PanelMessage({ children }: { children: React.ReactNode }) {
  return (
    <div className="h-[300px] flex items-center justify-center text-sm text-gray-500">
      {children}
    </div>
  );
}

export default function DashboardPage() {
  const [year, setYear] = useState(String(CURRENT_YEAR));

  const {
    data: analytics,
    isLoading: loadingAnalytics,
    isError: analyticsError,
  } = useCustomQuery<DashboardAnalytics>(
    { url: "super-admin/dashboard/analytics/" },
    { queryKey: ["dashboard", "analytics"] }
  );
  const {
    data: chart,
    isLoading: loadingChart,
    isError: chartError,
  } = useCustomQuery<RevenueChartData>(
    { url: "super-admin/dashboard/revenue-chart/", config: { params: { year } } },
    { queryKey: ["dashboard", "revenue-chart", year] }
  );
  const {
    data: planData,
    isLoading: loadingPlans,
    isError: plansError,
  } = useCustomQuery<unknown>(
    { url: "super-admin/dashboard/plan-distribution/" },
    { queryKey: ["dashboard", "plan-distribution"] }
  );
  const {
    data: activityData,
    isLoading: loadingActivity,
    isError: activityError,
  } = useCustomQuery<unknown>(
    { url: "super-admin/dashboard/recent-activities/" },
    { queryKey: ["dashboard", "recent-activities"] }
  );

  const revenue = (chart?.months ?? []).map((month, i) => ({
    month,
    revenue: Number(chart?.revenue?.[i] ?? 0),
  }));
  const plans = parsePlanDistribution(planData).map((p) => ({
    ...p,
    name: humanize(p.name),
  }));
  const activities = parseActivities(activityData);
  const stat = (value: React.ReactNode) => (analyticsError ? "—" : value);

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Revenue"
          value={stat(formatMoney(analytics?.total_revenue))}
          bg="#FCF6FF"
          loading={loadingAnalytics}
        >
          <Change value={analytics?.revenue_change_percentage} suffix="%" />
        </StatCard>
        <StatCard
          label="Active Organizations"
          value={stat(analytics?.total_active_agencies ?? 0)}
          bg="#FFF6F6"
          loading={loadingAnalytics}
        >
          <Change value={analytics?.active_agencies_change} />
        </StatCard>
        <StatCard
          label="Total Organizations"
          value={stat(analytics?.total_agencies ?? 0)}
          bg="#F6F9FF"
          loading={loadingAnalytics}
        >
          <Change value={analytics?.agencies_change} />
        </StatCard>
        <StatCard
          label="Total Active Caregivers"
          value={stat(analytics?.total_active_caregivers ?? 0)}
          bg="#EEFFF5"
          loading={loadingAnalytics}
        >
          {analytics && (
            <p className="text-gray-500 text-xs">of {analytics.total_caregivers} total</p>
          )}
        </StatCard>
      </div>

      <div className="grid md:grid-cols-2 grid-cols-1 gap-6">
        <Card className="md:col-span-2 p-4 ">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-medium">Revenue Overview</h2>
            <Select value={year} onValueChange={setYear}>
              <SelectTrigger className="w-28 h-9" aria-label="Revenue year">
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
          </div>
          {loadingChart ? (
            <div className="h-[360px] bg-gray-100 rounded animate-pulse" />
          ) : chartError ? (
            <PanelMessage>Could not load revenue.</PanelMessage>
          ) : (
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
          )}
        </Card>

        <Card className="p-6">
          <h2 className="font-semibold mb-6">Plan Distribution</h2>
          {loadingPlans ? (
            <div className="h-[300px] bg-gray-100 rounded animate-pulse" />
          ) : plansError ? (
            <PanelMessage>Could not load plan distribution.</PanelMessage>
          ) : plans.length === 0 ? (
            <PanelMessage>No plan data yet</PanelMessage>
          ) : (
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
          )}
        </Card>

        <Card className="p-6">
          <h2 className="font-semibold mb-6">Recent Activity</h2>
          {loadingActivity ? (
            <div className="h-[300px] bg-gray-100 rounded animate-pulse" />
          ) : activityError ? (
            <PanelMessage>Could not load recent activity.</PanelMessage>
          ) : activities.length === 0 ? (
            <PanelMessage>No recent activity</PanelMessage>
          ) : (
            <div className="space-y-4 max-h-[400px] overflow-y-auto custom-scrollbar">
              {activities.map((activity, index) => (
                <div key={index} className="flex gap-3">
                  <Avatar className="h-8 w-8">
                    {activity.picture && (
                      <AvatarImage src={activity.picture} alt={activity.actor} />
                    )}
                    <AvatarFallback className="text-xs">
                      {(activity.actor || activity.title).charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-[#1A1A1A]">{activity.title}</p>
                    <p className="text-sm text-[#666]">{activity.description}</p>
                    {activity.actor && (
                      <p className="text-xs text-[#999] mt-1">by {activity.actor}</p>
                    )}
                  </div>
                  <span className="text-xs text-[#666]">
                    {formatDate(activity.timestamp, "dd/MM/yyyy HH:mm")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
