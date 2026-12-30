"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useExportReport } from "@/hooks/useExportReport";
import { REPORTS } from "@/lib/reports";

const FORMATS = ["csv", "xlsx"];

/** Downloads a report for the chosen year. */
export default function ExportReports({ year }: { year: string }) {
  const { mutate, isPending } = useExportReport();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-9"
          isLoading={isPending}
          loadingText="Exporting..."
        >
          <Download className="w-4 h-4 mr-2" aria-hidden />
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="bg-white w-60">
        <DropdownMenuLabel>Reports for {year}</DropdownMenuLabel>
        {REPORTS.map(({ id, label }) => (
          <div key={id} className="flex items-center justify-between gap-2 pl-2 text-sm">
            {label}
            <div className="flex">
              {FORMATS.map((format) => (
                <DropdownMenuItem
                  key={format}
                  aria-label={`${label} as ${format.toUpperCase()}`}
                  className="cursor-pointer text-xs font-medium text-primary"
                  onSelect={() => mutate({ report: id, format, params: { year } })}
                >
                  {format.toUpperCase()}
                </DropdownMenuItem>
              ))}
            </div>
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
