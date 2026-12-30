"use client";

import { ExportMenu } from "@/components/ui/export-menu";

interface ExportOrganizationsProps {
  search: string;
  start: string;
  end: string;
}

export default function ExportOrganizations({ search, start, end }: ExportOrganizationsProps) {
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
    <ExportMenu
      title={filtered ? "Export matching organizations" : "Export all organizations"}
      note="Uses your search and dates, not the plan or status filter."
      url="super-admin/agencies/export/"
      name="organizations"
      params={params}
      className="border-primary w-full md:w-32 text-primary hover:bg-primary hover:text-white rounded-sm"
    />
  );
}
