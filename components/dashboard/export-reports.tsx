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
import { useCan } from "@/hooks/useCan";
import { useExportFile } from "@/hooks/useExportFile";
import type { ReportType } from "@/lib/reports";

const FORMATS = ["csv", "xlsx"];

interface ExportReportsProps {
  title: string;
  reports: ReportType[];
  /** The period to export. Without one, the button is disabled. */
  params?: Record<string, string>;
}

export default function ExportReports({ title, reports, params }: ExportReportsProps) {
  const { mutate, isPending } = useExportFile();
  const can = useCan();
  if (!can("export_reports")) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-9"
          disabled={!params || isPending}
          isLoading={isPending}
          loadingText="Exporting..."
        >
          <Download className="w-4 h-4 mr-2" aria-hidden />
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 text-secondary">
        <DropdownMenuLabel>{title}</DropdownMenuLabel>
        {reports.map(({ id, label }) => (
          <div key={id} className="flex items-center justify-between gap-2 pl-2 text-sm">
            {label}
            <div className="flex">
              {FORMATS.map((format) => (
                <DropdownMenuItem
                  key={format}
                  aria-label={`${label} as ${format.toUpperCase()}`}
                  className="cursor-pointer text-xs font-medium text-primary"
                  onSelect={() => 
                    params &&
                    mutate({ url: `super-admin/reports/${id}/export/`, name: id, format, params })
                  }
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
