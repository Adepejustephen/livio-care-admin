"use client";

import { useState } from "react";
import ExportReports from "@/components/dashboard/export-reports";
import { PanelMessage } from "@/components/dashboard/panel";
import ReportView from "@/components/reports/reportView";
import { Card } from "@/components/ui/card";
import { PeriodPicker } from "@/components/ui/period-picker";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePeriod } from "@/hooks/usePeriod";
import { REPORT_TABS } from "@/lib/reports";

export default function ReportsPage() {
  const [active, setActive] = useState(REPORT_TABS[0].id);
  const period = usePeriod("this-year");
  const { range } = period;
  const tab = REPORT_TABS.find(({ id }) => id === active) ?? REPORT_TABS[0];

  return (
    <div className="p-4 md:p-6 md:px-12">
      <Tabs value={active} onValueChange={setActive} className="w-full gap-6">
        <div className="border-b overflow-x-auto">
          <TabsList className="bg-transparent h-auto p-0 justify-start w-auto rounded-none">
            {REPORT_TABS.map(({ id, label }) => (
              <TabsTrigger
                key={id}
                value={id}
                className="border-0 rounded-none data-[state=active]:border-b-2 data-[state=active]:border-[#590054] data-[state=active]:text-[#590054] data-[state=active]:shadow-none px-4 py-3 text-base font-bold text-gray-500"
              >
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <PeriodPicker value={period} label="Report period" />
          <div className="ml-auto">
            <ExportReports
              title={`Export ${tab.label.toLowerCase()}`}
              reports={tab.reports}
              params={range?.params}
            />
          </div>
        </div>

        {REPORT_TABS.map(({ id, reports }) => (
          <TabsContent key={id} value={id} className="space-y-6">
            {range ? (
              reports.map((report, i) => (
                <ReportView key={report.id} report={report} range={range} showTotals={i === 0} />
              ))
            ) : (
              <Card className="p-6">
                <PanelMessage>{period.hint}</PanelMessage>
              </Card>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
