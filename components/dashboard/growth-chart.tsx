"use client";

import { Bar, BarChart, CartesianGrid, Legend, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Panel } from "@/components/dashboard/panel";
import useCustomQuery from "@/hooks/useCustomQuery";
import type { CancellationRow, GrowthRow, Report } from "@/interfaces/super-admin";
import { MONTHS, sumByMonth } from "@/lib/superAdmin";

/** New organizations against cancelled subscriptions, month by month. */
export default function GrowthChart({ year }: { year: string }) {
  const config = { params: { year, group_by: "month" } };
  const growth = useCustomQuery<Report<GrowthRow>>(
    { url: "super-admin/reports/growth/", config },
    { queryKey: ["dashboard", "growth", year] }
  );
  const cancellations = useCustomQuery<Report<CancellationRow>>(
    { url: "super-admin/reports/cancellations/", config },
    { queryKey: ["dashboard", "cancellations", year] }
  );

  const joined = sumByMonth(growth.data?.results, (row) => row.organizations);
  const cancelled = sumByMonth(cancellations.data?.results, (row) => row.cancellations);
  const rows = MONTHS.map((month, i) => ({
    month,
    joined: joined[i],
    cancelled: cancelled[i],
  }));
  const nothing = [...joined, ...cancelled].every((count) => count === 0);

  return (
    <Panel
      title="Growth and Cancellations"
      subject="growth"
      query={{
        isLoading: growth.isLoading || cancellations.isLoading,
        isError: growth.isError || cancellations.isError,
        error: growth.error ?? cancellations.error,
      }}
      empty={nothing && `No new organizations or cancellations in ${year}`}
    >
      <ChartContainer
        config={{
          joined: { label: "New organizations", color: "#6F2DA8" },
          cancelled: { label: "Cancellations", color: "#EB6834" },
        }}
        className="h-[300px] w-full"
      >
        <BarChart data={rows} barGap={2}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" axisLine={false} tickLine={false} interval={0} fontSize={11} />
          <YAxis allowDecimals={false} axisLine={false} tickLine={false} width={32} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Legend
            verticalAlign="top"
            align="right"
            wrapperStyle={{ paddingBottom: 8 }}
            formatter={(label) => <span className="text-gray-600">{label}</span>}
          />
          <Bar
            dataKey="joined"
            name="New organizations"
            fill="var(--color-joined)"
            radius={[4, 4, 0, 0]}
            maxBarSize={20}
          />
          <Bar
            dataKey="cancelled"
            name="Cancellations"
            fill="var(--color-cancelled)"
            radius={[4, 4, 0, 0]}
            maxBarSize={20}
          />
        </BarChart>
      </ChartContainer>
    </Panel>
  );
}
