"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { LoadingText } from "@/components/ui/loading-text";
import { useOrganizations } from "@/hooks/useOrganizations";

interface OrganizationPickerProps {
  value: string[];
  onChange: (ids: string[]) => void;
}

export default function OrganizationPicker({ value, onChange }: OrganizationPickerProps) {
  const [search, setSearch] = useState("");
  const { data, isLoading, isError, refetch, isRefetching } = useOrganizations();

  const term = search.trim().toLowerCase();
  const organizations = (data ?? []).filter(
    ({ agency_name, primary_email }) =>
      !term ||
      agency_name?.toLowerCase().includes(term) ||
      primary_email?.toLowerCase().includes(term)
  );

  const toggle = (id: string) =>
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);

  return (
    <div className="rounded-lg border border-[#E5E7EB] bg-white">
      <div className="flex items-center gap-3 border-b p-3">
        <Input
          aria-label="Search organizations"
          placeholder="Search organizations"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-9"
        />
        <span className="shrink-0 text-xs text-[#666666]">{value.length} selected</span>
      </div>
      <div className="max-h-56 overflow-y-auto custom-scrollbar p-1">
        {isLoading ? (
          <div className="p-4 text-sm text-gray-500">
            <LoadingText>Loading organizations...</LoadingText>
          </div>
        ) : isError ? (
          <div className="flex items-center justify-between gap-3 p-3 text-sm text-gray-500">
            Could not load organizations.
            <Button
              type="button"
              variant="outline"
              size="sm"
              isLoading={isRefetching}
              loadingText="Retrying..."
              onClick={() => refetch()}
            >
              Try again
            </Button>
          </div>
        ) : organizations.length === 0 ? (
          <p className="p-3 text-sm text-gray-500">No organizations found.</p>
        ) : (
          organizations.map(({ id, agency_name, primary_email }) => (
            <label
              key={id}
              className="flex cursor-pointer items-center gap-3 rounded-md p-2 hover:bg-[#F9FAFB]"
            >
              <Checkbox checked={value.includes(id)} onCheckedChange={() => toggle(id)} />
              <span className="min-w-0 text-sm">
                <span className="block truncate font-medium">{agency_name}</span>
                <span className="block truncate text-xs text-[#666666]">{primary_email}</span>
              </span>
            </label>
          ))
        )}
      </div>
    </div>
  );
}
