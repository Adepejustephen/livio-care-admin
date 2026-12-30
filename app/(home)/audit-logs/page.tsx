"use client";

import { useState } from "react";
import Image from "next/image";
import type { AxiosError } from "axios";
import { format } from "date-fns";
import { Search, X } from "lucide-react";
import AuditLogDetails, { type AuditFilter } from "@/components/audit-logs/auditLogDetails";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import useCustomQuery from "@/hooks/useCustomQuery";
import { useDebounce } from "@/hooks/useDebounce";
import type { AuditLog, Paginated } from "@/interfaces/super-admin";
import { formatAction } from "@/lib/activity";
import { formatDate, getTotalPages } from "@/lib/superAdmin";

const COLUMNS = ["Date", "Action", "Done by", "Organization", "Affected", "IP address", ""];
const EARLIEST = "2020-01-01";

// The API needs both ends of a range
const getRange = (start: string, end: string) =>
  start || end
    ? {
        start_date: start >= EARLIEST ? start : EARLIEST,
        end_date: end >= EARLIEST ? end : format(new Date(), "yyyy-MM-dd"),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }
    : {};

export default function AuditLogsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [filter, setFilter] = useState<AuditFilter | null>(null);
  const [selected, setSelected] = useState<AuditLog | null>(null);

  const today = format(new Date(), "yyyy-MM-dd");
  const term = useDebounce(search.trim());
  const params = {
    search: term || undefined,
    ...getRange(start, end),
    ...filter?.params,
    page,
  };
  const { data, isLoading, isError, error, refetch, isRefetching } = useCustomQuery<
    Paginated<AuditLog>
  >(
    { url: "super-admin/audit-logs/", config: { params } },
    { queryKey: ["audit-logs", params], staleTime: 0 }
  );

  const logs = data?.results ?? [];
  const denied = (error as AxiosError | null)?.response?.status === 403;
  const filtered = !!(search || start || end || filter);

  const clear = () => {
    setSearch("");
    setStart("");
    setEnd("");
    setFilter(null);
    setPage(1);
  };

  const changeStart = (value: string) => {
    setStart(value);
    if (end && value > end) setEnd(value);
    setPage(1);
  };

  const changeEnd = (value: string) => {
    setEnd(value);
    if (value >= EARLIEST && value < start) setStart(value);
    setPage(1);
  };

  return (
    <div className="p-4 md:p-6 md:px-12">
      <Card className="rounded-xl">
        <div className="border-b border-[#E5E7EB] px-4 md:px-6 pb-4 space-y-4">
          <div>
            <h2 className="text-lg font-medium">Audit Logs</h2>
            <p className="text-sm text-[#666666]">
              Every change made on the platform, who made it and when.
            </p>
          </div>

          <div className="flex flex-col md:flex-row md:items-end gap-3">
            <div className="relative flex-1 md:max-w-[320px]">
              <Input
                type="search"
                aria-label="Search audit logs"
                placeholder="Search logs"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="h-9 bg-[#F9FAFB] border-[#E5E7EB] pl-9 rounded-lg"
              />
              <Search className="absolute top-1/2 left-3 -translate-y-1/2 w-4 h-4 text-[#666666]" />
            </div>
            <label className="text-xs text-[#666666]">
              From
              <Input
                type="date"
                value={start}
                max={today}
                onChange={(e) => changeStart(e.target.value)}
                className="h-9 mt-1 bg-[#F9FAFB] border-[#E5E7EB]"
              />
            </label>
            <label className="text-xs text-[#666666]">
              To
              <Input
                type="date"
                value={end}
                max={today}
                onChange={(e) => changeEnd(e.target.value)}
                className="h-9 mt-1 bg-[#F9FAFB] border-[#E5E7EB]"
              />
            </label>
            {filtered && (
              <Button variant="outline" className="h-9 rounded-lg" onClick={clear}>
                Clear filters
              </Button>
            )}
          </div>

          {filter && (
            <span className="inline-flex max-w-full items-center gap-2 rounded-full bg-[#FCF6FF] px-3 py-1 text-xs font-medium text-primary">
              <span className="break-all">{filter.label}</span>
              <button
                type="button"
                aria-label={`Remove filter: ${filter.label}`}
                onClick={() => {
                  setFilter(null);
                  setPage(1);
                }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          )}
        </div>

        <div className="px-4 md:px-6 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                {COLUMNS.map((column) => (
                  <TableHead key={column}>
                    {column || <span className="sr-only">Details</span>}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 8 }, (_, row) => (
                  <TableRow key={row}>
                    {COLUMNS.map((column) => (
                      <TableCell key={column}>
                        <div className="h-4 bg-gray-200 rounded animate-pulse" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={COLUMNS.length}>
                    <div className="h-[360px] flex flex-col items-center justify-center gap-4">
                      <Image width={120} height={120} alt="" src="/EmptyNotification.svg" />
                      <p className="font-medium">
                        {denied
                          ? "Your role does not include access to audit logs."
                          : isError
                            ? "Could not load audit logs."
                            : filtered
                              ? "No logs match your filters."
                              : "No audit logs yet."}
                      </p>
                      {isError && !denied && (
                        <Button
                          variant="outline"
                          size="sm"
                          isLoading={isRefetching}
                          loadingText="Retrying..."
                          onClick={() => refetch()}
                        >
                          Try again
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="whitespace-nowrap text-[#666666]">
                      {formatDate(log.created_at, "d MMM yyyy, HH:mm")}
                    </TableCell>
                    <TableCell className="font-medium text-[#1A1A1A]">
                      {formatAction(log.action) || "—"}
                    </TableCell>
                    <TableCell className="text-[#666666]">{log.actor_email || "Unknown"}</TableCell>
                    <TableCell>{log.agency_name || "—"}</TableCell>
                    <TableCell>{log.target_type ? formatAction(log.target_type) : "—"}</TableCell>
                    <TableCell className="text-[#666666]">{log.ip_address || "—"}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => setSelected(log)}>
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {logs.length > 0 && (
          <Pagination
            currentPage={page}
            totalPages={getTotalPages(data, page)}
            onPageChange={setPage}
          />
        )}
      </Card>

      {selected && (
        <AuditLogDetails
          log={selected}
          onClose={() => setSelected(null)}
          onFilter={(next) => {
            setFilter(next);
            setPage(1);
            setSelected(null);
          }}
        />
      )}
    </div>
  );
}
