"use client";

import { useMutation } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { getRequest } from "@/api/axiosIntance";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const REPORTS = [
  { id: "revenue", label: "Revenue" },
  { id: "revenue-by-plan", label: "Revenue by plan" },
  { id: "growth", label: "Growth" },
  { id: "cancellations", label: "Cancellations" },
];
const FORMATS = ["csv", "xlsx"];

interface Export {
  report: string;
  format: string;
}

/** Downloads a report for the chosen year. */
export default function ExportReports({ year }: { year: string }) {
  const { mutate, isPending } = useMutation({
    mutationFn: async ({ report, format }: Export) => {
      const { data } = await getRequest(`super-admin/reports/${report}/export/`, {
        params: { year, format },
        responseType: "blob",
        // The answer is a file, not JSON
        headers: { Accept: "*/*" },
      });
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${report}-${year}.${format}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    onError: (error) => {
      const status = (error as { response?: { status?: number } }).response?.status;
      toast.error(
        status === 403
          ? "Your role does not include exporting reports."
          : "Could not export the report. Please try again."
      );
    },
  });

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
                  onSelect={() => mutate({ report: id, format })}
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
