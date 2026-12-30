"use client";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useExportFile } from "@/hooks/useExportFile";

const FORMATS = [
  { value: "csv", label: "CSV" },
  { value: "xlsx", label: "Excel" },
];

interface ExportOrganizationsProps {
  search: string;
  start: string;
  end: string;
}

export default function ExportOrganizations({ search, start, end }: ExportOrganizationsProps) {
  const { mutate, isPending } = useExportFile();
  const term = search.trim();

  const params: Record<string, string> = {};
  if (term) params.search = term;
  if (start || end) {
    // The API needs both ends of a range
    params.start_date = start || "2020-01-01";
    params.end_date = end || new Date().toISOString().slice(0, 10);
  }
  const filtered = Object.keys(params).length > 0;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="border-primary w-full md:w-32 text-primary hover:bg-primary hover:text-white rounded-sm"
          isLoading={isPending}
          loadingText="Exporting..."
        >
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 text-secondary">
        <DropdownMenuLabel>
          {filtered ? "Export matching organizations" : "Export all organizations"}
          <p className="text-xs font-normal text-[#666666]">
            Uses your search and dates, not the plan or status filter.
          </p>
        </DropdownMenuLabel>
        {FORMATS.map(({ value, label }) => (
          <DropdownMenuItem
            key={value}
            onSelect={() =>
              mutate({
                url: "super-admin/agencies/export/",
                name: "organizations",
                format: value,
                params,
              })
            }
          >
            {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
