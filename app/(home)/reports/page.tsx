"use client";

import { useState } from "react";
import { format } from "date-fns";
import ExportReports from "@/components/dashboard/export-reports";
import { PanelMessage } from "@/components/dashboard/panel";
import ReportView from "@/components/reports/reportView";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDebounce } from "@/hooks/useDebounce";
import { getReportRange, PERIODS, REPORT_TABS } from "@/lib/reports";

export default function ReportsPage() {
  const [active, setActive] = useState(REPORT_TABS[0].id);
  const [period, setPeriod] = useState("this-year");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const tab = REPORT_TABS.find(({ id }) => id === active) ?? REPORT_TABS[0];

  const from = useDebounce(start);
  const to = useDebounce(end);
  const incomplete = period === "custom" && !(start && end);
  const range = incomplete ? null : getReportRange(period, from, to);
  const today = format(new Date(), "yyyy-MM-dd");
  const dates = [
    { label: "From", value: start, onChange: setStart },
    { label: "To", value: end, onChange: setEnd },
  ];

  const changePeriod = (value: string) => {
    setPeriod(value);
    setStart("");
    setEnd("");
  };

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
          <Select value={period} onValueChange={changePeriod}>
            <SelectTrigger className="w-40 h-9 py-0 bg-white" aria-label="Report period">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PERIODS.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {period === "custom" &&
            dates.map(({ label, value, onChange }) => (
              <label key={label} className="text-xs text-[#666666]">
                {label}
                <Input
                  type="date"
                  value={value}
                  max={today}
                  onChange={(e) => onChange(e.target.value)}
                  className="h-9 mt-1 bg-white"
                />
              </label>
            ))}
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
                <PanelMessage>
                  {!incomplete && end < start
                    ? "The end date can't be before the start date."
                    : "Choose a start and end date to see this report."}
                </PanelMessage>
              </Card>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
