"use client";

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

const FORMATS = [
  { value: "csv", label: "CSV" },
  { value: "xlsx", label: "Excel" },
];

interface ExportMenuProps {
  title: string;
  note: string;
  url: string;
  /** File name without its extension. */
  name: string;
  /** Without these, the button is disabled. */
  params?: Record<string, string>;
  className?: string;
}

export function ExportMenu({ title, note, url, name, params, className }: ExportMenuProps) {
  const { mutate, isPending } = useExportFile();
  const can = useCan();
  if (!can("export_reports")) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className={className}
          disabled={!params || isPending}
          isLoading={isPending}
          loadingText="Exporting..."
        >
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 text-secondary">
        <DropdownMenuLabel>
          {title}
          <p className="text-xs font-normal text-[#666666]">{note}</p>
        </DropdownMenuLabel>
        {FORMATS.map(({ value, label }) => (
          <DropdownMenuItem key={value} onSelect={() => mutate({ url, name, format: value, params })}>
            {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
